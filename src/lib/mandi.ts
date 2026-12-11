/**
 * Agmarknet prices via data.gov.in (Government Open Data Licence – India).
 * data.gov.in refuses connections from cloud servers, so the app calls it from the
 * farmer's phone (CORS is open). The server route /api/mandi uses the same code as a backup.
 * The key below is the portal's published sample key (max 10 rows per call); set
 * NEXT_PUBLIC_DATA_GOV_IN_KEY to a free personal key from data.gov.in for higher limits.
 */
const KEY = process.env.NEXT_PUBLIC_DATA_GOV_IN_KEY || "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b";
const TODAY = "9ef84268-d588-465a-a308-a864a43d0070";
const HISTORY = "35985678-0d79-46b4-9ed6-6f13308a1d24";

export type MandiRow = {
  state: string; district: string; market: string; commodity: string; variety: string;
  date: string; min: number; max: number; modal: number;
};
export type Market = MandiRow & { km: number | null };
export type MandiData = {
  commodity: string; state: string; scope: "state" | "india"; updated?: string;
  markets: Market[]; history: { date: string; modal: number }[];
};

async function page(resource: string, filters: Record<string, string>, offset: number, sort?: string) {
  const u = new URL(`https://api.data.gov.in/resource/${resource}`);
  u.searchParams.set("api-key", KEY);
  u.searchParams.set("format", "json");
  u.searchParams.set("limit", "10");
  u.searchParams.set("offset", String(offset));
  for (const [k, v] of Object.entries(filters)) u.searchParams.set(`filters[${k}]`, v);
  if (sort) u.searchParams.set(`sort[${sort}]`, "desc");
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`data.gov.in ${r.status}`);
  return (await r.json()) as { total: number; records: Record<string, string | number>[]; updated_date?: string };
}

const num = (v: unknown) => Number(v) || 0;

async function many(resource: string, filters: Record<string, string>, maxRows: number, sort?: string) {
  const first = await page(resource, filters, 0, sort);
  const total = Math.min(first.total || 0, maxRows);
  const offsets: number[] = [];
  for (let o = 10; o < total; o += 10) offsets.push(o);
  const rest = await Promise.allSettled(offsets.map((o) => page(resource, filters, o, sort)));
  const recs = [...first.records];
  for (const r of rest) if (r.status === "fulfilled") recs.push(...r.value.records);
  return { total: first.total || 0, recs, updated: first.updated_date };
}

export async function todayPrices(state: string, commodity: string) {
  const filters: Record<string, string> = { commodity };
  if (state) filters["state.keyword"] = state;
  const { recs, total, updated } = await many(TODAY, filters, 80);
  const rows: MandiRow[] = recs.map((r) => ({
    state: String(r.state), district: String(r.district), market: String(r.market),
    commodity: String(r.commodity), variety: String(r.variety), date: String(r.arrival_date),
    min: num(r.min_price), max: num(r.max_price), modal: num(r.modal_price),
  }));
  return { rows, total, updated };
}

/** recent daily modal prices (oldest → newest) for a state, or a district if it has data */
export async function priceHistory(state: string, commodity: string, district?: string) {
  const filters: Record<string, string> = { Commodity: commodity };
  if (state) filters.State = state;
  if (district) filters.District = district;
  const { recs } = await many(HISTORY, filters, 60, "Arrival_Date");
  const byDate = new Map<string, number[]>();
  for (const r of recs) {
    const d = String(r.Arrival_Date);
    const v = num(r.Modal_Price);
    if (!v) continue;
    byDate.set(d, [...(byDate.get(d) || []), v]);
  }
  const toISO = (d: string) => d.split("/").reverse().join("-");
  return [...byDate.entries()]
    .map(([d, v]) => ({ date: toISO(d), modal: Math.round(v.reduce((a, b) => a + b, 0) / v.length) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

type Geo = { name: string; latitude: number; longitude: number; admin1?: string; admin2?: string; population?: number };
const geoMem = new Map<string, Promise<Geo[]>>();

async function geocode(name: string): Promise<Geo[]> {
  const key = name.toLowerCase();
  if (typeof localStorage !== "undefined") {
    const c = localStorage.getItem(`cw.geo.${key}`);
    if (c) return JSON.parse(c);
  }
  if (!geoMem.has(key)) {
    geoMem.set(key, (async () => {
      const u = new URL("https://geocoding-api.open-meteo.com/v1/search");
      u.search = new URLSearchParams({ name, count: "20", countryCode: "IN", language: "en" }).toString();
      try {
        const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
        const res = ((await r.json()) as { results?: Geo[] }).results || [];
        const slim = res.map(({ name, latitude, longitude, admin1, admin2, population }) => ({ name, latitude, longitude, admin1, admin2, population }));
        if (typeof localStorage !== "undefined") localStorage.setItem(`cw.geo.${key}`, JSON.stringify(slim));
        return slim;
      } catch {
        return [];
      }
    })());
  }
  return geoMem.get(key)!;
}

const norm = (s = "") => s.toLowerCase().replace(/district|\(.*?\)|[^a-z]/g, "");
const sameDistrict = (a?: string, b?: string) => {
  const x = norm(a), y = norm(b);
  return !!x && !!y && (x.startsWith(y.slice(0, 5)) || y.startsWith(x.slice(0, 5)));
};

/** Mandi location: market town inside the right district, else the district town; same state, most populous. */
export async function marketPoint(market: string, district: string, state: string) {
  const town = market.replace(/\(.*?\)|APMC|Mandi|Krishi Upaj|Sabzi|Grain|F&V|\bNew\b/gi, "").trim();
  const st = (g: Geo) => g.admin1?.toLowerCase() === state.toLowerCase();
  const byPop = (a: Geo, b: Geo) => (b.population || 0) - (a.population || 0);
  const [byTown, byDist] = await Promise.all([town ? geocode(town) : Promise.resolve([]), geocode(district.replace(/\(.*?\)/g, "").trim())]);
  const hit =
    byTown.filter((g) => st(g) && sameDistrict(g.admin2, district)).sort(byPop)[0] ||
    byDist.filter(st).sort(byPop)[0] ||
    byTown.filter(st).sort(byPop)[0];
  return hit ? { lat: hit.latitude, lon: hit.longitude } : null;
}

export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h)) * 1.3; // ×1.3 road-distance factor
}

/** Full mandi report: today's prices by market with distance, plus the recent trend. */
export async function mandiReport(o: {
  commodity: string; state?: string; district?: string; lat?: number; lon?: number;
}): Promise<MandiData> {
  const state = o.state || "";
  const [today, history] = await Promise.all([
    todayPrices(state, o.commodity),
    priceHistory(state, o.commodity, o.district || undefined)
      .then((h) => (h.length >= 3 || !o.district ? h : priceHistory(state, o.commodity)))
      .catch(() => []),
  ]);
  let rows = today.rows;
  let scope: "state" | "india" = "state";
  if (!rows.length && state) {
    rows = (await todayPrices("", o.commodity)).rows;
    scope = "india";
  }
  const byMarket = new Map<string, MandiRow>();
  for (const r of rows) {
    const k = `${r.market}|${r.district}`;
    const cur = byMarket.get(k);
    if (!cur || r.modal > cur.modal) byMarket.set(k, r);
  }
  const hasHome = Number.isFinite(o.lat) && Number.isFinite(o.lon) && (o.lat !== 0 || o.lon !== 0);
  const markets = await Promise.all(
    [...byMarket.values()].map(async (m) => {
      if (!hasHome) return { ...m, km: null };
      const pt = await marketPoint(m.market, m.district, m.state);
      return { ...m, km: pt ? Math.round(km({ lat: o.lat!, lon: o.lon! }, pt)) : null };
    }),
  );
  return { commodity: o.commodity, state, scope, updated: today.updated, markets, history };
}
