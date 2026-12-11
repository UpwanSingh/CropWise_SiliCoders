"use client";

import clsx from "clsx";
import { Check, Plus, Trash } from "lucide-react";
import { useState } from "react";
import { CropAdder } from "@/components/FarmForms";
import { Btn, Card, Page, SectionTitle } from "@/components/ui";
import { cropById, cropPrice, stageOf } from "@/lib/crops";
import { inr, LANGS, useI18n } from "@/lib/i18n";
import { daysSince, saveProfile, useProfile } from "@/lib/profile";

const KIND_ICON: Record<string, string> = {
  irrigate: "💧", fertilize: "🧪", scout: "🔍", spray: "💨", harvest: "🌾", field: "🧑‍🌾",
};

export default function Crops() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const [adding, setAdding] = useState(false);
  const locale = LANGS.find((l) => l.code === lang)!.speech;

  return (
    <Page
      title={t("My crops")}
      sub={t("Day-by-day plan from sowing to harvest")}
      action={!adding && <Btn variant="soft" onClick={() => setAdding(true)}><Plus size={20} /> {t("Add")}</Btn>}
    >
      {adding && (
        <Card className="mb-4">
          <CropAdder onAdded={() => setAdding(false)} />
        </Card>
      )}
      {p.crops.length === 0 && !adding && (
        <Card>
          <p className="mb-3">{t("Add your crop to get a daily plan and alerts")}</p>
          <Btn onClick={() => setAdding(true)}><Plus size={20} /> {t("Add crop")}</Btn>
        </Card>
      )}

      {p.crops.map((fc) => {
        const c = cropById(fc.cropId);
        if (!c) return null;
        const d = daysSince(fc.sownOn);
        const sown = new Date(fc.sownOn + "T00:00:00");
        const at = (day: number) => new Date(sown.getTime() + day * 864e5).toLocaleDateString(locale, { day: "numeric", month: "short" });
        const income = ((c.yieldQ[0] + c.yieldQ[1]) / 2) * cropPrice(c) * fc.acres;
        return (
          <section key={fc.id} id={fc.id} className="mb-8 scroll-mt-20">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{c.icon}</span>
              <div className="flex-1">
                <h2 className="text-2xl font-bold">{t(c.name)}</h2>
                <div className="num text-ink-2">
                  {fc.acres} {t("acres")} · {t("sown")} {at(0)} · {t("harvest around {date}", { date: at(c.days) })}
                </div>
              </div>
              <button
                onClick={() => confirm(t("Remove this crop?")) && saveProfile({ crops: p.crops.filter((x) => x.id !== fc.id) })}
                className="min-h-11 min-w-11 rounded-full text-ink-3 hover:bg-danger-soft hover:text-danger"
                aria-label={t("Remove")}
              >
                <Trash size={20} className="mx-auto" />
              </button>
            </div>

            {/* stage timeline */}
            <div className="mt-4">
              <div className="relative flex h-10 overflow-hidden rounded-xl border border-line bg-card">
                {c.stages.map((s, i) => {
                  const end = c.stages[i + 1]?.from ?? c.days;
                  const w = ((end - s.from) / c.days) * 100;
                  const on = d >= s.from && d < end;
                  return (
                    <div
                      key={s.name}
                      style={{ width: `${w}%` }}
                      className={clsx(
                        "flex items-center justify-center border-r border-white/60 px-1 text-[11px] font-semibold leading-tight",
                        on ? "bg-leaf text-white" : d >= end ? "bg-leaf-soft text-leaf" : "bg-card text-ink-3",
                      )}
                      title={t(s.name)}
                    >
                      <span className="line-clamp-2 text-center">{t(s.name)}</span>
                    </div>
                  );
                })}
                {d >= 0 && d <= c.days && (
                  <div className="absolute inset-y-0 w-0.5 bg-mustard" style={{ left: `${(d / c.days) * 100}%` }} />
                )}
              </div>
              <div className="mt-1 text-sm font-semibold text-leaf">
                {d < 0 ? t("Sowing in {n} days", { n: -d }) : d > c.days ? t("Ready for harvest") : t("Day {n} · {stage}", { n: d, stage: t(stageOf(c, d).name) })}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Card className="!p-3"><div className="text-xs text-ink-3">{t("Expected yield")}</div><div className="num font-bold">{Math.round(c.yieldQ[0] * fc.acres)}–{Math.round(c.yieldQ[1] * fc.acres)} q</div></Card>
              <Card className="!p-3"><div className="text-xs text-ink-3">{c.msp ? t("MSP") : t("Typical price")}</div><div className="num font-bold">{inr(cropPrice(c))}/q</div></Card>
              <Card className="!p-3"><div className="text-xs text-ink-3">{t("Gross income")}</div><div className="num font-bold">{inr(income)}</div></Card>
            </div>

            <p className="mt-2 rounded-xl bg-soil-soft px-3 py-2 text-[15px] text-soil">
              🌱 <b>{t("Seed")}:</b> <span className="num">{+(c.seed.qty * fc.acres).toFixed(2)} {c.seed.unit}</span> {t("for {a} acres", { a: fc.acres })} · {t(c.seed.note)}
            </p>

            <SectionTitle>{t("Full plan")}</SectionTitle>
            <ol className="relative space-y-2 border-l-2 border-line pl-4">
              {c.tasks.map((k, i) => {
                const key = `${fc.id}:${i}`;
                const done = !!p.done[key];
                const past = k.day < d;
                return (
                  <li key={key} className="relative">
                    <span className={clsx("absolute -left-[23px] top-3 h-3 w-3 rounded-full border-2", done ? "border-leaf bg-leaf" : past ? "border-danger bg-card" : "border-line bg-card")} />
                    <div className={clsx("flex items-start gap-3 rounded-xl border p-3", done ? "border-leaf/20 bg-leaf-soft/50" : "border-line bg-card")}>
                      <span className="text-xl" aria-hidden>{KIND_ICON[k.kind]}</span>
                      <div className="flex-1">
                        <div className="num text-sm font-semibold text-ink-3">{at(k.day)} · {t("Day {n}", { n: k.day })}</div>
                        <div className={clsx("leading-snug", done && "text-ink-3 line-through")}>{t(k.text)}</div>
                      </div>
                      <button
                        onClick={() => saveProfile((pp) => {
                          const next = { ...pp.done };
                          if (next[key]) delete next[key]; else next[key] = Date.now();
                          return { done: next };
                        })}
                        className={clsx("flex min-h-11 min-w-11 items-center justify-center rounded-full border-2", done ? "border-leaf bg-leaf text-white" : "border-line text-ink-3")}
                        aria-label={done ? t("Mark not done") : t("Mark done")}
                        aria-pressed={done}
                      >
                        <Check size={18} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </Page>
  );
}
