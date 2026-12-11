"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";
import { CropSelect } from "@/components/CropSelect";
import { Card, Field, inputCls, Page, SectionTitle, Speak } from "@/components/ui";
import { cropById, cropPrice } from "@/lib/crops";
import { inr, L, useI18n } from "@/lib/i18n";
import { useProfile } from "@/lib/profile";

const SPLIT = [
  { k: "seed", label: L("Seed"), pct: 0.15 },
  { k: "fert", label: L("Fertilizer & manure"), pct: 0.2 },
  { k: "pest", label: L("Pesticides"), pct: 0.1 },
  { k: "labour", label: L("Labour"), pct: 0.3 },
  { k: "water", label: L("Irrigation / diesel / power"), pct: 0.1 },
  { k: "machine", label: L("Tractor & machines"), pct: 0.15 },
];

export default function Profit() {
  const { t } = useI18n();
  const p = useProfile();
  const [cropId, setCropId] = useState("wheat");
  const [acres, setAcres] = useState(1);
  const [yieldQ, setYieldQ] = useState(20);
  const [price, setPrice] = useState(2610);
  const [costs, setCosts] = useState<Record<string, number>>({});
  const [rent, setRent] = useState(0);

  useEffect(() => {
    if (p.crops[0]) {
      setCropId(p.crops[0].cropId);
      setAcres(p.crops[0].acres);
    }
  }, [p.crops]);

  useEffect(() => {
    const c = cropById(cropId);
    if (!c) return;
    setYieldQ((c.yieldQ[0] + c.yieldQ[1]) / 2);
    setPrice(cropPrice(c));
    setCosts(Object.fromEntries(SPLIT.map((s) => [s.k, Math.round(c.costAcre * s.pct)])));
  }, [cropId]);

  const crop = cropById(cropId)!;
  const costAcre = Object.values(costs).reduce((a, b) => a + (b || 0), 0) + rent;
  const income = yieldQ * price * acres;
  const totalCost = costAcre * acres;
  const profit = income - totalCost;
  const breakeven = yieldQ > 0 ? costAcre / yieldQ : 0;

  const speech = t("Income {i}, cost {c}, profit {p}. You need at least {b} per quintal to cover costs.", {
    i: inr(income), c: inr(totalCost), p: inr(profit), b: inr(breakeven),
  });

  return (
    <Page title={t("Profit calculator")} sub={t("Know your profit before you sow")}>
      <CropSelect value={cropId} onChange={setCropId} />

      <Card className={clsx("rise mt-4", profit >= 0 ? "border-leaf/30 bg-leaf-soft" : "border-danger/30 bg-danger-soft")}>
        <div className="flex items-start justify-between">
          <div>
            <div className="text-sm font-semibold text-ink-2">{profit >= 0 ? t("Expected profit") : t("Expected loss")}</div>
            <div className={clsx("num text-4xl font-extrabold", profit >= 0 ? "text-leaf" : "text-danger")}>{inr(profit)}</div>
            <div className="num text-ink-2">{inr(profit / acres)} {t("per acre")}</div>
          </div>
          <Speak text={speech} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 num">
          <div><div className="text-xs text-ink-3">{t("Income")}</div><div className="font-bold">{inr(income)}</div></div>
          <div><div className="text-xs text-ink-3">{t("Cost")}</div><div className="font-bold">{inr(totalCost)}</div></div>
          <div><div className="text-xs text-ink-3">{t("Break-even price")}</div><div className="font-bold">{inr(breakeven)}/q</div></div>
        </div>
        {crop.msp && (
          <p className="mt-2 text-[15px]">
            {breakeven < crop.msp
              ? t("Your cost per quintal is below MSP ({m}) — selling at MSP is profitable.", { m: inr(crop.msp) })
              : t("Your cost per quintal is above MSP ({m}). Reduce costs or raise yield.", { m: inr(crop.msp) })}
          </p>
        )}
      </Card>

      <SectionTitle>{t("Your numbers")}</SectionTitle>
      <Card className="grid gap-3 sm:grid-cols-3">
        <Field label={t("Area (acres)")}><input type="number" inputMode="decimal" min={0.1} step={0.1} value={acres} onChange={(e) => setAcres(Math.max(0.1, Number(e.target.value)))} className={inputCls} /></Field>
        <Field label={t("Yield (quintal per acre)")}><input type="number" inputMode="decimal" value={yieldQ} onChange={(e) => setYieldQ(Number(e.target.value))} className={inputCls} /></Field>
        <Field label={t("Selling price (₹ per quintal)")} hint={crop.msp ? t("MSP: {m}", { m: inr(crop.msp) }) : undefined}><input type="number" inputMode="decimal" value={price} onChange={(e) => setPrice(Number(e.target.value))} className={inputCls} /></Field>
      </Card>

      <SectionTitle>{t("Costs per acre (₹)")}</SectionTitle>
      <Card className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SPLIT.map((s) => (
          <Field key={s.k} label={t(s.label)}>
            <input type="number" inputMode="decimal" value={costs[s.k] ?? 0} onChange={(e) => setCosts({ ...costs, [s.k]: Number(e.target.value) })} className={inputCls} />
          </Field>
        ))}
        <Field label={t("Land rent (if leased)")}><input type="number" inputMode="decimal" value={rent} onChange={(e) => setRent(Number(e.target.value))} className={inputCls} /></Field>
      </Card>
      <p className="mt-2 text-xs text-ink-3">{t("Starting costs are typical paid-out costs; change them to your real costs. MSP: kharif 2026-27 and rabi 2027-28 as approved by the Union Cabinet.")}</p>
    </Page>
  );
}
