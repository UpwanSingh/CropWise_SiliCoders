"use client";

import { Phone } from "lucide-react";
import { useState } from "react";
import { Card, inputCls, Page, SectionTitle, Speak } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { BANNED, RESTRICTED, SAFETY } from "@/lib/pesticides";
import { HELPLINES } from "@/lib/schemes";

export default function Help() {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const hitB = q.length >= 3 ? BANNED.filter((b) => b.toLowerCase().includes(q.toLowerCase())) : [];
  const hitR = q.length >= 3 ? RESTRICTED.filter((b) => b.name.toLowerCase().includes(q.toLowerCase())) : [];

  return (
    <Page title={t("Helplines & safety")} sub={t("Free numbers that answer farmers")}>
      <ul className="space-y-2">
        {HELPLINES.map((h) => (
          <li key={h.name}>
            <a href={`tel:${h.number.replace(/-/g, "")}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 hover:border-leaf/40">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-leaf text-white"><Phone size={22} /></span>
              <span className="flex-1">
                <span className="block font-bold">{t(h.name)}</span>
                <span className="block text-sm text-ink-2">{t(h.note)}</span>
              </span>
              <span className="num text-lg font-bold text-leaf">{h.number}</span>
            </a>
          </li>
        ))}
      </ul>

      <SectionTitle>{t("Is this pesticide banned?")}</SectionTitle>
      <Card>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Type the chemical name from the label")} className={inputCls} aria-label={t("Type the chemical name from the label")} />
        {q.length >= 3 && (
          <div className="mt-3">
            {hitB.map((b) => <p key={b} className="rounded-xl bg-danger-soft p-3 font-semibold text-danger">⛔ {b}: {t("BANNED in India — do not buy or use")}</p>)}
            {hitR.map((r) => <p key={r.name} className="mt-2 rounded-xl bg-warn-soft p-3 font-semibold text-warn">⚠️ {r.name}: {t(r.rule)}</p>)}
            {!hitB.length && !hitR.length && <p className="rounded-xl bg-leaf-soft p-3 text-leaf">✓ {t("Not on the banned list. Still use only as per the label.")}</p>}
          </div>
        )}
      </Card>

      <SectionTitle right={<Speak text={SAFETY.map((s) => t(s)).join(". ")} />}>{t("Spray safely")}</SectionTitle>
      <Card>
        <ul className="space-y-2">
          {SAFETY.map((s) => <li key={s} className="flex gap-2"><span>🧤</span><span>{t(s)}</span></li>)}
        </ul>
      </Card>

      <SectionTitle>{t("Banned pesticides in India")}</SectionTitle>
      <Card>
        <p className="text-[15px] leading-relaxed text-ink-2">{BANNED.join(" · ")}</p>
        <p className="mt-3 text-xs text-ink-3">{t("Source: CIB&RC / Gazette orders (2018 order and S.O. 4294(E), Oct 2023). The list changes — confirm with your agriculture officer.")}</p>
      </Card>
    </Page>
  );
}
