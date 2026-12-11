"use client";

import Link from "next/link";
import { Page } from "@/components/ui";
import { L, useI18n } from "@/lib/i18n";

const ITEMS = [
  { href: "/claim", icon: "🧊", label: L("Crop damaged?"), sub: L("Insurance claim in 72 hours") },
  { href: "/diary", icon: "📒", label: L("Farm diary"), sub: L("Real cost and profit") },
  { href: "/animals", icon: "🐄", label: L("My animals"), sub: L("Heat alerts, vaccines") },
  { href: "/crops", icon: "🌾", label: L("My crops"), sub: L("Day-by-day plan") },
  { href: "/weather", icon: "⛅", label: L("Weather"), sub: L("Spray window, rain, soil water") },
  { href: "/recommend", icon: "🌱", label: L("What to sow next"), sub: L("Best crop for your land") },
  { href: "/tools/fertilizer", icon: "🧪", label: L("Fertilizer calculator"), sub: L("Bags from soil card") },
  { href: "/tools/profit", icon: "📊", label: L("Profit calculator"), sub: L("Income, cost, break-even") },
  { href: "/schemes", icon: "🏛️", label: L("Schemes for me"), sub: L("PM-KISAN, insurance, KCC") },
  { href: "/help", icon: "📞", label: L("Helplines & safety"), sub: L("Free numbers, banned pesticides") },
  { href: "/settings", icon: "⚙️", label: L("My farm"), sub: L("Location, land, language") },
];

export default function More() {
  const { t } = useI18n();
  return (
    <Page title={t("More")}>
      <div className="grid grid-cols-2 gap-2">
        {ITEMS.map((x) => (
          <Link key={x.href} href={x.href} className="flex min-h-28 flex-col justify-between rounded-2xl border border-line bg-card p-3.5 hover:border-leaf/40">
            <span className="text-3xl">{x.icon}</span>
            <span>
              <span className="block font-bold leading-tight">{t(x.label)}</span>
              <span className="block text-sm leading-tight text-ink-3">{t(x.sub)}</span>
            </span>
          </Link>
        ))}
      </div>
    </Page>
  );
}
