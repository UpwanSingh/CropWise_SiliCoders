"use client";

import clsx from "clsx";
import { Minus, Phone, Plus } from "lucide-react";
import { useWeather } from "@/components/Providers";
import { Card, Page, SectionTitle, Speak } from "@/components/ui";
import { L, LANGS, useI18n } from "@/lib/i18n";
import { coldNight, HEAT_ADVICE, heatOutlook, relevantVaccines, vaccineDue } from "@/lib/livestock";
import { emptyProfile, saveProfile, todayISO, useProfile } from "@/lib/profile";
import { hourLabel } from "@/lib/weather";

const KINDS = [
  { id: "cow", icon: "🐄", label: L("Cows") },
  { id: "buffalo", icon: "🐃", label: L("Buffaloes") },
  { id: "goat", icon: "🐐", label: L("Goats / sheep") },
] as const;

const LEVEL_UI = {
  none: { cls: "bg-leaf-soft text-leaf border-leaf/25", text: L("No heat stress for animals") },
  mild: { cls: "bg-mustard-soft text-warn border-mustard", text: L("Mild heat stress") },
  moderate: { cls: "bg-warn-soft text-warn border-warn/30", text: L("Moderate heat stress — milk may drop") },
  severe: { cls: "bg-danger-soft text-danger border-danger/30", text: L("Severe heat stress") },
  danger: { cls: "bg-danger text-white border-danger", text: L("Dangerous heat for animals") },
};

export default function Animals() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const { w } = useWeather();
  const a = { ...emptyProfile.animals, ...p.animals, vacc: { ...(p.animals?.vacc ?? {}) } };
  const locale = LANGS.find((l) => l.code === lang)!.speech;
  const set = (k: "cow" | "buffalo" | "goat", d: number) => saveProfile({ animals: { ...a, [k]: Math.max(0, a[k] + d) } });
  const heat = w ? heatOutlook(w) : null;
  const cold = w ? coldNight(w) : null;
  const vaccines = relevantVaccines(a);

  return (
    <Page title={t("My animals")} sub={t("Heat alerts and vaccination reminders")}>
      <div className="grid grid-cols-3 gap-2">
        {KINDS.map((k) => (
          <Card key={k.id} className="!p-3 text-center">
            <div className="text-3xl">{k.icon}</div>
            <div className="text-sm font-semibold">{t(k.label)}</div>
            <div className="mt-1 flex items-center justify-center gap-2">
              <button onClick={() => set(k.id, -1)} className="flex h-10 w-10 items-center justify-center rounded-full bg-paper" aria-label={t("Less")}><Minus size={18} /></button>
              <span className="num w-6 text-xl font-bold">{a[k.id]}</span>
              <button onClick={() => set(k.id, 1)} className="flex h-10 w-10 items-center justify-center rounded-full bg-leaf text-white" aria-label={t("More")}><Plus size={18} /></button>
            </div>
          </Card>
        ))}
      </div>

      {heat && (
        <>
          <SectionTitle right={heat.level !== "none" ? <Speak label="" text={[t(LEVEL_UI[heat.level].text), ...HEAT_ADVICE[heat.level].map((x) => t(x))].join(". ")} /> : undefined}>
            {t("Heat stress (next 3 days)")}
          </SectionTitle>
          <Card className={clsx("border", LEVEL_UI[heat.level].cls)}>
            <div className="flex items-center justify-between">
              <span className="font-bold">{t(LEVEL_UI[heat.level].text)}</span>
              <span className="num text-sm">THI {heat.thi} · {hourLabel(heat.time)} {new Date(heat.time).toLocaleDateString(locale, { weekday: "short" })}</span>
            </div>
            {heat.level !== "none" && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-ink">
                {HEAT_ADVICE[heat.level].map((x) => <li key={x}>{t(x)}</li>)}
              </ul>
            )}
          </Card>
          {cold !== null && cold <= 6 && (
            <Card className="mt-2 border-sky/30 bg-sky-soft text-sky">
              <div className="font-bold">🥶 {t("Cold nights ({t}°C): keep calves and goats indoors, dry bedding, cover with jute sacks, give lukewarm water.", { t: Math.round(cold) })}</div>
            </Card>
          )}
        </>
      )}

      {vaccines.length > 0 && (
        <>
          <SectionTitle>{t("Vaccination calendar")}</SectionTitle>
          <ul className="space-y-2">
            {vaccines.map((v) => {
              const last = a.vacc[v.id];
              const d = vaccineDue(v, last);
              const badge = {
                unknown: { cls: "bg-line text-ink-2", text: t("Not recorded") },
                done: { cls: "bg-leaf-soft text-leaf", text: t("Done") },
                ok: { cls: "bg-leaf-soft text-leaf", text: t("Due in {n} days", { n: d.days }) },
                soon: { cls: "bg-mustard-soft text-warn", text: t("Due in {n} days", { n: d.days }) },
                overdue: { cls: "bg-danger-soft text-danger", text: t("Overdue by {n} days", { n: -d.days }) },
              }[d.status];
              return (
                <li key={v.id} className="rounded-2xl border border-line bg-card p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold leading-snug">{t(v.name)}</div>
                      <div className="text-sm text-ink-2">{t(v.forWhom)} · {t(v.note)}</div>
                    </div>
                    <span className={clsx("shrink-0 rounded-full px-2 py-0.5 text-xs font-bold", badge.cls)}>{badge.text}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-ink-3">{t("Last given")}:</span>
                    <input
                      type="date"
                      value={last ?? ""}
                      max={todayISO()}
                      onChange={(e) => saveProfile({ animals: { ...a, vacc: { ...a.vacc, [v.id]: e.target.value } } })}
                      className="min-h-10 rounded-lg border border-line bg-paper px-2"
                      aria-label={t("Last given")}
                    />
                    <button onClick={() => saveProfile({ animals: { ...a, vacc: { ...a.vacc, [v.id]: todayISO() } } })} className="min-h-10 rounded-lg bg-leaf-soft px-3 font-semibold text-leaf">
                      {t("Given today")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-ink-3">{t("Most vaccines are free in government vaccination drives. Ask your village vet or the animal husbandry office for dates.")}</p>
        </>
      )}

      <a href="tel:1962" className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-leaf font-semibold text-white">
        <Phone size={20} /> {t("Animal sick? Call mobile vet 1962")}
      </a>
    </Page>
  );
}
