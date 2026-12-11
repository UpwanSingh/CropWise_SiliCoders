"use client";

import clsx from "clsx";
import Link from "next/link";
import { useMemo } from "react";
import { Card, LinkBtn, Page, Speak } from "@/components/ui";
import { inr, useI18n } from "@/lib/i18n";
import { useProfile } from "@/lib/profile";
import { recommend } from "@/lib/recommend";

export default function Recommend() {
  const { t } = useI18n();
  const p = useProfile();
  const recs = useMemo(() => recommend(p), [p]);
  const top = recs.slice(0, 5);

  return (
    <Page title={t("What to sow next")} sub={t("Ranked for your soil, water, season and profit")}>
      <p className="mb-3 text-[15px] text-ink-2">
        {t("Based on")}: <b>{t({ alluvial: "Alluvial (domat)", black: "Black (kali / regur)", red: "Red", loam: "Loam", clay: "Clay (chiknī)", sandy: "Sandy (balui)", laterite: "Laterite" }[p.soil])}</b>
        {" · "}<b>{t({ tubewell: "Tubewell / borewell", canal: "Canal", drip: "Drip / sprinkler", rainfed: "Rain only" }[p.irrigation])}</b>
        {p.soilCard.ph !== undefined && <> · pH <b>{p.soilCard.ph}</b></>}
        {" · "}<Link href="/settings" className="font-semibold text-leaf underline">{t("Change")}</Link>
      </p>
      {top.length === 0 && <Card>{t("No crop has its sowing window in the next 2 months.")}</Card>}
      <ol className="space-y-3">
        {top.map((r, i) => (
          <li key={r.crop.id}>
            <Card className={clsx("rise", i === 0 && "border-leaf/40 ring-2 ring-mustard/60")}>
              <div className="flex items-start gap-3">
                <span className="text-4xl">{r.crop.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold">{i + 1}. {t(r.crop.name)}</h2>
                    {i === 0 && <span className="rounded-full bg-mustard px-2 text-xs font-bold">{t("Best pick")}</span>}
                  </div>
                  <div className="num text-ink-2">
                    {t("Profit about {p} per acre", { p: inr(r.profitAcre) })}
                  </div>
                </div>
                <Speak label="" text={`${t(r.crop.name)}. ${t("Profit about {p} per acre", { p: inr(r.profitAcre) })}. ${r.reasons.map((x) => t(x.text, x.vars)).join(". ")}`} />
              </div>
              <ul className="mt-3 grid gap-1 text-[15px] sm:grid-cols-2">
                {r.reasons.map((x) => (
                  <li key={x.text} className={clsx("flex gap-1.5", x.good ? "text-leaf" : "text-danger")}>
                    <span>{x.good ? "✓" : "✗"}</span><span className="text-ink">{t(x.text, x.vars)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2">
                <LinkBtn href="/tools/profit" variant="ghost" className="flex-1">{t("Check profit")}</LinkBtn>
                <LinkBtn href="/crops" variant="soft" className="flex-1">{t("Plan this crop")}</LinkBtn>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-ink-3">{t("Estimates use average yield, MSP or typical price and typical costs. Check local seed varieties with your KVK.")}</p>
    </Page>
  );
}
