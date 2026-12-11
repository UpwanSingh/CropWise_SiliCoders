"use client";

import clsx from "clsx";
import { Camera } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CropSelect } from "@/components/CropSelect";
import { Card, Chip, Field, inputCls, Page, SectionTitle, Speak } from "@/components/ui";
import { cropById } from "@/lib/crops";
import { BAG_KG, fertilizerPlan, PRICES } from "@/lib/fertilizer";
import { inr, LANGS, useI18n } from "@/lib/i18n";
import { compressImage } from "@/lib/photos";
import { saveProfile, useProfile, type SoilCard } from "@/lib/profile";

const RATING: Record<string, string> = { low: "bg-danger-soft text-danger", medium: "bg-mustard-soft text-warn", high: "bg-leaf-soft text-leaf" };

export default function Fertilizer() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const locale = LANGS.find((l) => l.code === lang)!.speech;
  const [cropId, setCropId] = useState("wheat");
  const [acres, setAcres] = useState(1);
  const [useDap, setUseDap] = useState(true);
  const [prices, setPrices] = useState(PRICES);

  useEffect(() => {
    if (p.crops[0]) {
      setCropId(p.crops[0].cropId);
      setAcres(p.crops[0].acres);
    }
  }, [p.crops]);

  const crop = cropById(cropId)!;
  const card = p.soilCard;
  const plan = fertilizerPlan(crop, acres, card, prices, useDap);
  const fc = p.crops.find((f) => f.cropId === cropId);
  const dateOf = (day: number) =>
    fc ? new Date(new Date(fc.sownOn + "T00:00:00").getTime() + day * 864e5).toLocaleDateString(locale, { day: "numeric", month: "short" }) : null;

  const scanRef = useRef<HTMLInputElement>(null);
  const [scan, setScan] = useState<{ busy: boolean; msg?: string; ok?: boolean }>({ busy: false });
  const scanCard = async (f?: File) => {
    if (!f) return;
    if (!navigator.onLine) return setScan({ busy: false, msg: t("Scanning needs internet. Type the values below instead.") });
    setScan({ busy: true });
    try {
      const image = await compressImage(f, 1600, 0.85);
      const r = await fetch("/api/soilcard", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image }) });
      if (r.status === 503) return setScan({ busy: false, msg: t("Card scanning is not switched on. Type the values below.") });
      if (r.status === 429) return setScan({ busy: false, msg: t("The free AI is busy. Please wait 45 seconds and ask again.") });
      const j = await r.json();
      if (!r.ok || !j.isSoilCard) return setScan({ busy: false, msg: t("Could not read a Soil Health Card in this photo. Take a clear, flat photo in daylight.") });
      const next: SoilCard = {};
      for (const k of ["n", "p", "k", "ph", "oc", "ec"] as const) if (typeof j[k] === "number") next[k] = j[k];
      saveProfile((pp) => ({ soilCard: { ...pp.soilCard, ...next } }));
      setScan({ busy: false, ok: true, msg: t("Values filled from your card. Please check each number with your card.") + (j.notes ? ` (${j.notes})` : "") });
    } catch {
      setScan({ busy: false, msg: t("Could not read the card. Type the values below.") });
    }
  };

  const setCard = (k: keyof SoilCard, v: string) =>
    saveProfile((pp) => ({ soilCard: { ...pp.soilCard, [k]: v === "" ? undefined : Number(v) } }));

  const speech = t("For {crop} on {a} acres: {u} bags urea, {d} bags {dap}, {m} bags potash. Total cost about {c}.", {
    crop: t(crop.name), a: acres, u: plan.bags.urea, d: plan.bags.dap, dap: useDap ? "DAP" : "SSP", m: plan.bags.mop, c: inr(plan.cost),
  });

  return (
    <Page title={t("Fertilizer calculator")} sub={t("Exact bags from your Soil Health Card — no waste")}>
      <CropSelect value={cropId} onChange={setCropId} />

      <Card className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label={t("Area (acres)")}><input type="number" inputMode="decimal" min={0.1} step={0.1} value={acres} onChange={(e) => setAcres(Math.max(0.1, Number(e.target.value)))} className={inputCls} /></Field>
        <div>
          <div className="mb-1 font-semibold">{t("Phosphorus source")}</div>
          <div className="flex gap-2">
            <Chip active={useDap} onClick={() => setUseDap(true)}>DAP</Chip>
            <Chip active={!useDap} onClick={() => setUseDap(false)}>SSP</Chip>
          </div>
        </div>
      </Card>

      <SectionTitle>{t("Soil Health Card values")}</SectionTitle>
      <Card>
        <input ref={scanRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { scanCard(e.target.files?.[0]); e.target.value = ""; }} />
        <button onClick={() => scanRef.current?.click()} disabled={scan.busy} className="mb-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-leaf/40 bg-leaf-soft font-semibold text-leaf">
          <Camera size={20} /> {scan.busy ? t("Reading your card…") : t("Scan Soil Health Card with camera")}
        </button>
        {scan.msg && <p className={clsx("mb-3 rounded-xl p-3 text-[15px]", scan.ok ? "bg-leaf-soft text-leaf" : "bg-warn-soft text-warn")}>{scan.msg}</p>}
        <p className="mb-3 text-[15px] text-ink-2">{t("Enter from your card (kg per hectare). Leave empty if you have no card — the standard dose is used.")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {([
            ["n", t("Nitrogen (N)"), plan.ratings.n], ["p", t("Phosphorus (P)"), plan.ratings.p], ["k", t("Potash (K)"), plan.ratings.k],
          ] as const).map(([k, label, r]) => (
            <Field key={k} label={label}>
              <div className="relative">
                <input type="number" inputMode="decimal" value={card[k] ?? ""} onChange={(e) => setCard(k, e.target.value)} className={inputCls} placeholder="—" />
                {r && <span className={clsx("absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 text-xs font-bold", RATING[r])}>{t({ low: "Low", medium: "Medium", high: "High" }[r] ?? r)}</span>}
              </div>
            </Field>
          ))}
          <Field label={t("pH")}><input type="number" inputMode="decimal" step={0.1} value={card.ph ?? ""} onChange={(e) => setCard("ph", e.target.value)} className={inputCls} placeholder="—" /></Field>
          <Field label={t("Organic carbon %")}><input type="number" inputMode="decimal" step={0.01} value={card.oc ?? ""} onChange={(e) => setCard("oc", e.target.value)} className={inputCls} placeholder="—" /></Field>
        </div>
      </Card>

      <SectionTitle right={<Speak text={speech} />}>{t("What to buy")}</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {([
          ["Urea", plan.bags.urea, plan.kg.urea, BAG_KG.urea],
          [useDap ? "DAP" : "SSP", plan.bags.dap, plan.kg.dap, 50],
          ["MOP (Potash)", plan.bags.mop, plan.kg.mop, 50],
        ] as const).map(([n, bags, kg, bag]) => (
          <Card key={n} className="text-center !p-3">
            <div className="text-sm font-semibold text-ink-2">{n}</div>
            <div className="num text-3xl font-bold text-leaf">{bags}</div>
            <div className="text-sm text-ink-3 num">{t("bags of {b} kg", { b: bag })} · {kg} kg</div>
          </Card>
        ))}
      </div>
      <Card className="mt-2 flex items-center justify-between">
        <span className="font-semibold">{t("Total cost")}</span>
        <span className="num text-2xl font-bold">{inr(plan.cost)}</span>
      </Card>
      <p className="mt-1 text-sm text-ink-3 num">
        {t("Nutrient per acre")}: N {plan.kgPerAcre.n} · P₂O₅ {plan.kgPerAcre.p} · K₂O {plan.kgPerAcre.k} kg
      </p>

      <SectionTitle>{t("When to apply urea")}</SectionTitle>
      <ul className="space-y-2">
        {plan.splits.map((s, i) => (
          <li key={i} className="flex items-center justify-between rounded-xl border border-line bg-card p-3">
            <span>
              <b>{s.day === 0 ? t("At sowing (basal)") : t("Day {n} after sowing", { n: s.day })}</b>
              {dateOf(s.day) && <span className="text-ink-3"> · {dateOf(s.day)}</span>}
              {i === 0 && <span className="block text-sm text-ink-3">{t("with all {p} and potash", { p: useDap ? "DAP" : "SSP" })}</span>}
            </span>
            <span className="num font-bold">{s.ureaKg} kg {t("urea")}</span>
          </li>
        ))}
      </ul>

      {plan.notes.length > 0 && (
        <div className="mt-3 space-y-2">
          {plan.notes.includes("acidic") && <p className="rounded-xl bg-warn-soft p-3 text-warn">{t("Soil is acidic (pH below 5.5): apply agricultural lime 2–4 quintal per acre a month before sowing.")}</p>}
          {plan.notes.includes("alkaline") && <p className="rounded-xl bg-warn-soft p-3 text-warn">{t("Soil is alkaline (pH above 8.5): apply gypsum as per soil test and add organic manure.")}</p>}
          {plan.notes.includes("lowOC") && <p className="rounded-xl bg-warn-soft p-3 text-warn">{t("Organic carbon is low: add 4–5 tonnes farmyard manure or 1 tonne vermicompost per acre.")}</p>}
          {plan.notes.includes("ssp") && <p className="rounded-xl bg-leaf-soft p-3 text-leaf">{t("SSP also gives sulphur and calcium — good for oilseeds and pulses.")}</p>}
        </div>
      )}

      <SectionTitle>{t("Prices (₹ per bag)")}</SectionTitle>
      <Card className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["urea", "dap", "ssp", "mop"] as const).map((k) => (
          <Field key={k} label={k.toUpperCase()}>
            <input type="number" inputMode="decimal" value={prices[k]} onChange={(e) => setPrices({ ...prices, [k]: Number(e.target.value) })} className={inputCls} />
          </Field>
        ))}
      </Card>
      <p className="mt-2 text-xs text-ink-3">{t("Urea ₹266.50 and DAP ₹1,350 are government-fixed MRPs. Never pay more — report overcharging to your agriculture officer.")}</p>
    </Page>
  );
}
