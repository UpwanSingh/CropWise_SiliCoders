"use client";

import clsx from "clsx";
import { Navigation, Plus, Search, Trash } from "lucide-react";
import { useState } from "react";
import { CROPS, cropById, inSowingWindow } from "@/lib/crops";
import { L, useI18n } from "@/lib/i18n";
import { saveProfile, todayISO, uid, useProfile, type Irrigation, type Place, type SoilType } from "@/lib/profile";
import { Btn, Chip, Field, inputCls } from "./ui";

type GeoResult = { name: string; latitude: number; longitude: number; admin1?: string; admin2?: string };

export function PlacePicker({ onDone }: { onDone?: (p: Place) => void }) {
  const { t, lang } = useI18n();
  const profile = useProfile();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<GeoResult[]>([]);
  const [busy, setBusy] = useState<"gps" | "search" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const choose = (pl: Place) => {
    saveProfile({ place: pl });
    setResults([]);
    onDone?.(pl);
  };

  const gps = () => {
    if (!navigator.geolocation) return setErr(t("Location is not available on this phone. Search your village instead."));
    setBusy("gps");
    setErr(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        let pl: Place = { lat, lon, label: `${lat.toFixed(3)}, ${lon.toFixed(3)}` };
        try {
          // free client-side reverse geocoding (browser-only terms)
          const r = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
          );
          const j = await r.json();
          const admin: { name: string; adminLevel?: number }[] = j.localityInfo?.administrative || [];
          const district = admin.find((a) => a.adminLevel === 5)?.name?.replace(/ district$/i, "");
          pl = {
            lat, lon,
            label: j.locality || j.city || district || pl.label,
            district: district || j.city,
            state: j.principalSubdivision,
          };
        } catch {}
        setBusy(null);
        choose(pl);
      },
      (e) => {
        setBusy(null);
        setErr(e.code === 1 ? t("Location permission was denied. Search your village instead.") : t("Could not get location. Search your village instead."));
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  };

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (q.trim().length < 2) return;
    setBusy("search");
    setErr(null);
    try {
      const r = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=8&countryCode=IN&language=${lang === "en" ? "en" : lang}`,
      );
      const j = await r.json();
      setResults(j.results || []);
      if (!j.results?.length) setErr(t("No place found. Try the nearest town or block name."));
    } catch {
      setErr(t("Search needs internet."));
    }
    setBusy(null);
  };

  return (
    <div className="space-y-3">
      <Btn onClick={gps} disabled={busy !== null} className="w-full">
        <Navigation size={20} /> {busy === "gps" ? t("Finding you…") : t("Use my current location")}
      </Btn>
      <div className="text-center text-sm text-ink-3">{t("or")}</div>
      <form onSubmit={search} className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Village, town or block")}
          className={inputCls}
          aria-label={t("Village, town or block")}
        />
        <Btn type="submit" variant="ghost" aria-label={t("Search")} disabled={busy !== null}>
          <Search size={20} />
        </Btn>
      </form>
      {err && <p className="text-sm text-danger">{err}</p>}
      {results.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
          {results.map((r) => (
            <li key={`${r.latitude},${r.longitude}`}>
              <button
                className="w-full px-3 py-3 text-left hover:bg-paper"
                onClick={() =>
                  choose({ lat: r.latitude, lon: r.longitude, label: r.name, district: r.admin2, state: r.admin1 })
                }
              >
                <div className="font-semibold">{r.name}</div>
                <div className="text-sm text-ink-3">{[r.admin2, r.admin1].filter(Boolean).join(", ")}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
      {profile.place && (
        <p className="rounded-xl bg-leaf-soft px-3 py-2 text-leaf">
          ✓ {profile.place.label}
          {profile.place.district ? `, ${profile.place.district}` : ""}
          {profile.place.state ? `, ${profile.place.state}` : ""}
        </p>
      )}
    </div>
  );
}

export const SOILS: { id: SoilType; label: string; hint: string }[] = [
  { id: "alluvial", label: L("Alluvial (domat)"), hint: L("River plains, light brown") },
  { id: "black", label: L("Black (kali / regur)"), hint: L("Cracks when dry, sticky when wet") },
  { id: "red", label: L("Red"), hint: L("Reddish, light, drains fast") },
  { id: "loam", label: L("Loam"), hint: L("Soft, crumbly, holds water well") },
  { id: "clay", label: L("Clay (chiknī)"), hint: L("Heavy, holds water long") },
  { id: "sandy", label: L("Sandy (balui)"), hint: L("Loose, dries quickly") },
  { id: "laterite", label: L("Laterite"), hint: L("Hilly, red, gravelly") },
];

export const IRRIGATION: { id: Irrigation; label: string; icon: string }[] = [
  { id: "tubewell", label: L("Tubewell / borewell"), icon: "🚰" },
  { id: "canal", label: L("Canal"), icon: "🏞️" },
  { id: "drip", label: L("Drip / sprinkler"), icon: "💧" },
  { id: "rainfed", label: L("Rain only"), icon: "🌧️" },
];

export function LandForm() {
  const { t } = useI18n();
  const p = useProfile();
  return (
    <div className="space-y-5">
      <Field label={t("Total land (acres)")} hint={t("1 acre ≈ 2.5 bigha in many states; 1 hectare = 2.47 acres")}>
        <input
          type="number"
          inputMode="decimal"
          min={0.1}
          step={0.1}
          value={p.landAcres}
          onChange={(e) => saveProfile({ landAcres: Math.max(0, Number(e.target.value)) })}
          className={inputCls}
        />
      </Field>
      <div>
        <div className="mb-2 font-semibold">{t("Water source")}</div>
        <div className="grid grid-cols-2 gap-2">
          {IRRIGATION.map((i) => (
            <button
              key={i.id}
              onClick={() => saveProfile({ irrigation: i.id })}
              className={clsx(
                "flex min-h-14 items-center gap-2 rounded-xl border px-3 text-left font-semibold",
                p.irrigation === i.id ? "border-leaf bg-leaf-soft text-leaf" : "border-line bg-card",
              )}
            >
              <span className="text-2xl">{i.icon}</span> {t(i.label)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-2 font-semibold">{t("Soil type")}</div>
        <div className="grid gap-2 sm:grid-cols-2">
          {SOILS.map((s) => (
            <button
              key={s.id}
              onClick={() => saveProfile({ soil: s.id })}
              className={clsx(
                "rounded-xl border px-3 py-2 text-left",
                p.soil === s.id ? "border-leaf bg-leaf-soft" : "border-line bg-card",
              )}
            >
              <div className="font-semibold">{t(s.label)}</div>
              <div className="text-sm text-ink-3">{t(s.hint)}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CropAdder({ onAdded }: { onAdded?: () => void }) {
  const { t } = useI18n();
  const p = useProfile();
  const [cropId, setCropId] = useState<string | null>(null);
  const [ago, setAgo] = useState<number | null>(null);
  const [date, setDate] = useState(todayISO());
  const [acres, setAcres] = useState(1);

  const crop = cropId ? cropById(cropId) : null;
  const sorted = [...CROPS].sort((a, b) => Number(inSowingWindow(b, new Date(), 60)) - Number(inSowingWindow(a, new Date(), 60)));

  const add = () => {
    if (!cropId) return;
    const sownOn = ago !== null ? todayISO(new Date(Date.now() - ago * 864e5)) : date;
    saveProfile({ crops: [...p.crops, { id: uid(), cropId, sownOn, acres }] });
    setCropId(null);
    setAgo(null);
    onAdded?.();
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 font-semibold">{t("Which crop?")}</div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {sorted.map((c) => (
            <button
              key={c.id}
              onClick={() => setCropId(c.id)}
              className={clsx(
                "flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center text-sm font-semibold leading-tight",
                cropId === c.id ? "border-leaf bg-leaf-soft text-leaf" : "border-line bg-card",
              )}
            >
              <span className="text-2xl">{c.icon}</span>
              {t(c.name)}
            </button>
          ))}
        </div>
      </div>
      {crop && (
        <div className="rise space-y-4 rounded-2xl border border-line bg-paper p-4">
          <div>
            <div className="mb-2 font-semibold">{t("When did you sow / transplant {crop}?", { crop: t(crop.name) })}</div>
            <div className="flex flex-wrap gap-2">
              {[
                { d: -14, l: L("In 2 weeks") }, { d: 0, l: L("Today") }, { d: 7, l: L("1 week ago") }, { d: 15, l: L("2 weeks ago") },
                { d: 30, l: L("1 month ago") }, { d: 60, l: L("2 months ago") }, { d: 90, l: L("3 months ago") },
              ].map((o) => (
                <Chip key={o.d} active={ago === o.d} onClick={() => setAgo(o.d)}>{t(o.l)}</Chip>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm text-ink-2">
              {t("or exact date")}
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setAgo(null);
                }}
                className={clsx(inputCls, "max-w-48")}
              />
            </div>
          </div>
          <Field label={t("Area (acres)")}>
            <input type="number" inputMode="decimal" min={0.1} step={0.1} value={acres}
              onChange={(e) => setAcres(Math.max(0.1, Number(e.target.value)))} className={inputCls} />
          </Field>
          <p className="rounded-xl bg-soil-soft px-3 py-2 text-[15px] text-soil">
            🌱 <b>{t("Seed")}:</b> <span className="num">{+(crop.seed.qty * acres).toFixed(2)} {crop.seed.unit}</span> {t("for {a} acres", { a: acres })} · {t(crop.seed.note)}
          </p>
          <Btn onClick={add} className="w-full"><Plus size={20} /> {t("Add {crop}", { crop: t(crop.name) })}</Btn>
        </div>
      )}
    </div>
  );
}

export function CropList() {
  const { t } = useI18n();
  const p = useProfile();
  if (!p.crops.length) return <p className="text-ink-3">{t("No crops added yet.")}</p>;
  return (
    <ul className="space-y-2">
      {p.crops.map((fc) => {
        const c = cropById(fc.cropId);
        if (!c) return null;
        return (
          <li key={fc.id} className="flex items-center gap-3 rounded-xl border border-line bg-card p-3">
            <span className="text-2xl">{c.icon}</span>
            <div className="flex-1">
              <div className="font-semibold">{t(c.name)}</div>
              <div className="text-sm text-ink-3 num">{fc.acres} {t("acres")} · {t("sown")} {fc.sownOn}</div>
            </div>
            <button
              onClick={() => saveProfile({ crops: p.crops.filter((x) => x.id !== fc.id) })}
              className="min-h-11 min-w-11 rounded-full text-ink-3 hover:bg-danger-soft hover:text-danger"
              aria-label={t("Remove")}
            >
              <Trash size={20} className="mx-auto" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
