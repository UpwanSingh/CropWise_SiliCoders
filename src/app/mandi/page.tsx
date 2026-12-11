"use client";

import clsx from "clsx";
import { RefreshCw, TrendingDown, TrendingUp, Truck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, Chip, Field, inputCls, Page, SectionTitle, Share, Skeleton, Speak } from "@/components/ui";
import { CROPS, cropById, cropPrice } from "@/lib/crops";
import { inr, useI18n } from "@/lib/i18n";
import { mandiReport, type MandiData } from "@/lib/mandi";
import { useProfile } from "@/lib/profile";

type Resp = MandiData;

export default function Mandi() {
  const { t } = useI18n();
  const p = useProfile();
  const [cropId, setCropId] = useState<string>("");
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cached, setCached] = useState<number | null>(null);
  const [qty, setQty] = useState(20);
  const [rate, setRate] = useState(1.5); // ₹ per quintal per km
  const [comm, setComm] = useState(2); // % commission + handling

  useEffect(() => {
    if (!cropId) setCropId(p.crops[0]?.cropId ?? "wheat");
  }, [p.crops, cropId]);

  const crop = cropById(cropId);

  useEffect(() => {
    if (!crop) return;
    const fc = p.crops.find((f) => f.cropId === crop.id);
    setQty(Math.round(((crop.yieldQ[0] + crop.yieldQ[1]) / 2) * (fc?.acres ?? 1)));
  }, [crop, p.crops]);

  const load = useCallback(async () => {
    if (!crop) return;
    const key = `cw.mandi.${crop.id}.${p.place?.state ?? ""}`;
    const c = localStorage.getItem(key);
    if (c) {
      const j = JSON.parse(c);
      setData(j.data);
      setCached(j.at);
    } else setData(null);
    if (!navigator.onLine) return;
    setLoading(true);
    setErr(null);
    try {
      const args = {
        commodity: crop.agmark, state: p.place?.state ?? "", district: p.place?.district ?? "",
        lat: p.place?.lat, lon: p.place?.lon,
      };
      let j: Resp;
      try {
        // direct from the phone (data.gov.in blocks cloud servers)
        j = await mandiReport(args);
      } catch {
        const qs = new URLSearchParams({ ...args, lat: String(args.lat ?? ""), lon: String(args.lon ?? "") } as Record<string, string>);
        const r = await fetch(`/api/mandi?${qs}`);
        if (!r.ok) throw new Error("mandi");
        j = await r.json();
      }
      setData(j);
      setCached(null);
      localStorage.setItem(key, JSON.stringify({ at: Date.now(), data: j }));
    } catch {
      setErr(t("Could not load today's prices. Showing the last saved prices if any."));
    }
    setLoading(false);
  }, [crop, p.place, t]);

  useEffect(() => { load(); }, [load]);

  const ranked = useMemo(() => {
    if (!data) return [];
    // unknown distance: assume the median distance of the known mandis so it is not unfairly favoured
    const known = data.markets.map((m) => m.km).filter((k): k is number => k !== null).sort((a, b) => a - b);
    const median = known.length ? known[Math.floor(known.length / 2)] : 0;
    return data.markets
      .map((m) => {
        const transport = (m.km ?? median) * rate;
        const net = m.modal * (1 - comm / 100) - transport;
        return { ...m, transport, net };
      })
      .sort((a, b) => Number(a.km === null) - Number(b.km === null) || b.net - a.net);
  }, [data, rate, comm]);

  const best = ranked[0];
  const msp = crop?.msp;
  const hist = data?.history ?? [];
  const trend = hist.length >= 4 ? hist[hist.length - 1].modal - hist[Math.max(0, hist.length - 8)].modal : 0;
  const myCrops = p.crops.map((f) => f.cropId);

  return (
    <Page title={t("Mandi prices")} sub={t("Where to sell for the most money in hand")}>
      <div className="scroll-x -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {[...CROPS].sort((a, b) => Number(myCrops.includes(b.id)) - Number(myCrops.includes(a.id))).map((c) => (
          <Chip key={c.id} active={cropId === c.id} onClick={() => setCropId(c.id)}><span>{c.icon}</span> {t(c.name)}</Chip>
        ))}
      </div>

      {loading && !data && <div className="space-y-2"><Skeleton className="h-28" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div>}
      {err && <p className="mb-3 rounded-xl bg-warn-soft p-3 text-warn">{err}</p>}
      {cached && <p className="mb-3 text-sm text-ink-3">{t("Saved prices from {time}", { time: new Date(cached).toLocaleString() })}</p>}

      {data && crop && (
        <>
          {best ? (
            <Card className="rise border-leaf/30 bg-leaf-soft">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-leaf">{t("Best place to sell today")}</div>
                  <div className="text-2xl font-bold">{best.market}</div>
                  <div className="text-ink-2">{best.district}{best.km !== null ? ` · ~${best.km} km` : ""}</div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Speak label="" text={t("Best place to sell {crop} today is {market}. Price {price} per quintal. After transport and commission you get about {net} per quintal.", {
                    crop: t(crop.name), market: best.market, price: inr(best.modal), net: inr(best.net),
                  })} />
                  <Share label="" text={`${t(crop.name)} — ${t("Mandi prices")} (${new Date().toLocaleDateString("en-IN")})\n${ranked.slice(0, 5).map((m, i) => `${i + 1}. ${m.market} (${m.district}): ${inr(m.modal)}/q`).join("\n")}${msp ? `\nMSP: ${inr(msp)}` : ""}`} />
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div><div className="text-xs text-ink-3">{t("Mandi price")}</div><div className="num text-xl font-bold">{inr(best.modal)}</div></div>
                <div><div className="text-xs text-ink-3">{t("In hand / q")}</div><div className="num text-xl font-bold text-leaf">{inr(best.net)}</div></div>
                <div><div className="text-xs text-ink-3">{t("For {q} q", { q: qty })}</div><div className="num text-xl font-bold">{inr(best.net * qty)}</div></div>
              </div>
              {msp && (
                <div className={clsx("mt-3 rounded-xl p-2.5 text-[15px] font-semibold", best.modal >= msp ? "bg-card text-leaf" : "bg-danger-soft text-danger")}>
                  {best.modal >= msp
                    ? t("Above MSP ({msp}) by {d}", { msp: inr(msp), d: inr(best.modal - msp) })
                    : t("Below MSP ({msp}). Check government procurement centres before selling.", { msp: inr(msp) })}
                </div>
              )}
            </Card>
          ) : (
            <Card>{t("No price reported today for {crop} in {state}.", { crop: t(crop.name), state: p.place?.state ?? "" })}</Card>
          )}

          {hist.length >= 3 && (
            <>
              <SectionTitle right={
                <span className={clsx("inline-flex items-center gap-1 font-semibold", trend >= 0 ? "text-leaf" : "text-danger")}>
                  {trend >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />} {trend >= 0 ? "+" : ""}{inr(trend).replace("₹-", "-₹")}
                </span>
              }>{t("Price trend")}</SectionTitle>
              <Card><Spark data={hist} msp={msp} /></Card>
              <p className="mt-1 text-sm text-ink-3">{t("Trend only — prices can change any day. Not a guarantee.")}</p>
            </>
          )}

          <SectionTitle right={<button onClick={load} className="inline-flex min-h-11 items-center gap-1 font-semibold text-leaf"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /> {t("Refresh")}</button>}>
            {t("All mandis ({n})", { n: ranked.length })}
          </SectionTitle>
          <ul className="space-y-2">
            {ranked.slice(0, 25).map((m, i) => (
              <li key={m.market + m.district} className="rounded-2xl border border-line bg-card p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold">{i + 1}. {m.market}</div>
                    <div className="text-sm text-ink-3">{m.district}{data.scope === "india" ? `, ${m.state}` : ""} · {m.variety}</div>
                  </div>
                  <div className="text-right num">
                    <div className="font-bold">{inr(m.modal)}</div>
                    <div className="text-xs text-ink-3">{inr(m.min)}–{inr(m.max)}</div>
                  </div>
                </div>
                <div className="mt-1 flex items-center justify-between text-sm num">
                  <span className="inline-flex items-center gap-1 text-ink-2"><Truck size={15} /> {m.km !== null ? `~${m.km} km · −${inr(m.transport)}` : `${t("distance unknown")} · −${inr(m.transport)}?`}</span>
                  <span className="font-semibold text-leaf">{t("In hand")}: {inr(m.net)}/q</span>
                </div>
              </li>
            ))}
          </ul>

          <SectionTitle>{t("Your costs")}</SectionTitle>
          <Card className="grid gap-3 sm:grid-cols-3">
            <Field label={t("Quantity (quintal)")}><input type="number" inputMode="decimal" value={qty} onChange={(e) => setQty(Number(e.target.value))} className={inputCls} /></Field>
            <Field label={t("Transport ₹ per quintal per km")}><input type="number" inputMode="decimal" step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className={inputCls} /></Field>
            <Field label={t("Commission + handling %")}><input type="number" inputMode="decimal" step={0.5} value={comm} onChange={(e) => setComm(Number(e.target.value))} className={inputCls} /></Field>
          </Card>
          <p className="mt-3 text-xs text-ink-3">
            {t("Source: Agmarknet via data.gov.in (Government Open Data Licence – India). Distance is estimated from district centre.")}
            {data.scope === "india" && ` ${t("No report from your state today, so all-India prices are shown.")}`}
          </p>
        </>
      )}
      {crop && !crop.msp && data && <p className="mt-2 text-xs text-ink-3">{t("No MSP for this crop. Typical price used in calculators: {p}/q", { p: inr(cropPrice(crop)) })}</p>}
    </Page>
  );
}

function Spark({ data, msp }: { data: { date: string; modal: number }[]; msp?: number }) {
  const W = 600, H = 140, P = 8;
  const vals = data.map((d) => d.modal);
  const lo = Math.min(...vals, msp ?? Infinity) * 0.98;
  const hi = Math.max(...vals, msp ?? -Infinity) * 1.02;
  const x = (i: number) => P + (i / Math.max(1, data.length - 1)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - lo) / Math.max(1, hi - lo)) * (H - 2 * P);
  const pts = data.map((d, i) => `${x(i)},${y(d.modal)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-36 w-full" role="img" aria-label="price trend">
        {msp && <line x1={P} x2={W - P} y1={y(msp)} y2={y(msp)} stroke="#f2b705" strokeWidth="2" strokeDasharray="6 5" />}
        <polyline points={pts} fill="none" stroke="#1c5a39" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => <circle key={d.date} cx={x(i)} cy={y(d.modal)} r="3.5" fill="#1c5a39" />)}
      </svg>
      <div className="flex justify-between text-xs text-ink-3 num">
        <span>{data[0].date.slice(5)}</span>
        {msp && <span className="text-warn">— — MSP {inr(msp)}</span>}
        <span>{data[data.length - 1].date.slice(5)}</span>
      </div>
    </div>
  );
}
