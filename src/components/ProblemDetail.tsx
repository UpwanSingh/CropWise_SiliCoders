"use client";

import clsx from "clsx";
import { Phone } from "lucide-react";
import { useWeather } from "@/components/Providers";
import { weatherRisk, type Problem } from "@/lib/diseases";
import { L, useI18n } from "@/lib/i18n";
import { Card, levelStyle, Share, Speak } from "./ui";

const KIND: Record<string, string> = { fungus: L("Fungus"), bacteria: L("Bacteria"), virus: L("Virus"), insect: L("Insect pest"), nutrient: L("Nutrient problem") };

export function ProblemDetail({ p }: { p: Problem }) {
  const { t } = useI18n();
  const { w } = useWeather();
  const risk = w ? weatherRisk(p, w) : null;
  const speech = [
    t(p.name), t(p.look),
    t("Prevention") + ": " + p.prevent.map((x) => t(x)).join(". "),
    t("Organic") + ": " + p.organic.map((x) => t(x)).join(". "),
    p.chemical.length ? t("Chemical") + ": " + p.chemical.map((c) => `${c.product}, ${t(c.dose)}`).join(". ") : "",
  ].join(". ");

  return (
    <Card className="rise space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="rounded-full bg-soil-soft px-2.5 py-0.5 text-sm font-semibold text-soil">{t(KIND[p.kind])}</span>
          <h3 className="mt-1 text-2xl font-bold">{t(p.name)}</h3>
        </div>
        <div className="flex gap-1.5"><Speak label="" text={speech} /><Share label="" text={speech} /></div>
      </div>
      <p className="text-ink-2">{t(p.look)}</p>

      {risk && risk.level !== "low" && (
        <div className={clsx("rounded-xl border p-3 font-semibold", levelStyle[risk.level === "high" ? "danger" : "warn"])}>
          🦠 {risk.level === "high" ? t("Weather now strongly favours this problem — act early.") : t("Weather now favours this problem — keep watching.")}
        </div>
      )}

      <Block icon="🛡️" title={t("1. Prevent")} items={p.prevent.map((x) => t(x))} />
      <Block icon="🌿" title={t("2. Organic / low-cost control")} items={p.organic.map((x) => t(x))} />
      {p.chemical.length > 0 && (
        <div>
          <div className="mb-1 font-bold">🧴 {t("3. Chemical (only if needed)")}</div>
          <ul className="space-y-1.5">
            {p.chemical.map((c) => (
              <li key={c.product} className="rounded-xl bg-paper p-3">
                <div className="font-semibold">{c.product}</div>
                <div className="text-ink-2">{t(c.dose)}{c.note ? ` · ${t(c.note)}` : ""}</div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-ink-3">{t("Ask the shop for these chemical names (any brand). Read the label, wear gloves and mask, and spray in a good spray window.")}</p>
        </div>
      )}

      <a href="tel:18001801551" className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-leaf/30 bg-leaf-soft font-semibold text-leaf">
        <Phone size={20} /> {t("Not sure? Call Kisan Call Centre 1800-180-1551 (free)")}
      </a>
    </Card>
  );
}

function Block({ icon, title, items }: { icon: string; title: string; items: string[] }) {
  return (
    <div>
      <div className="mb-1 font-bold">{icon} {title}</div>
      <ul className="list-disc space-y-1 pl-6 text-ink-2">
        {items.map((x) => <li key={x}>{x}</li>)}
      </ul>
    </div>
  );
}
