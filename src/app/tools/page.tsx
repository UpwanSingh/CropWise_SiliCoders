"use client";

import Link from "next/link";
import { Page } from "@/components/ui";
import { L, useI18n } from "@/lib/i18n";

const TOOLS = [
  { href: "/tools/fertilizer", icon: "🧪", label: L("Fertilizer calculator"), sub: L("Bags of urea, DAP and potash from your Soil Health Card") },
  { href: "/tools/profit", icon: "📊", label: L("Profit calculator"), sub: L("Income, cost and break-even price per acre") },
  { href: "/recommend", icon: "🌱", label: L("What to sow next"), sub: L("Best crop for your land") },
  { href: "/schemes#kcc", icon: "💳", label: L("KCC interest calculator"), sub: L("Crop loan at 4% interest") },
];

export default function Tools() {
  const { t } = useI18n();
  return (
    <Page title={t("Calculators")}>
      <ul className="space-y-2">
        {TOOLS.map((x) => (
          <li key={x.href}>
            <Link href={x.href} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 hover:border-leaf/40">
              <span className="text-3xl">{x.icon}</span>
              <span>
                <span className="block font-bold">{t(x.label)}</span>
                <span className="block text-ink-2">{t(x.sub)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
