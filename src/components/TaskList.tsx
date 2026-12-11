"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import type { DueTask } from "@/lib/advisories";
import { useI18n } from "@/lib/i18n";
import { saveProfile } from "@/lib/profile";

const KIND_ICON: Record<string, string> = {
  irrigate: "💧", fertilize: "🧪", scout: "🔍", spray: "💨", harvest: "🌾", field: "🧑‍🌾",
};

export function TaskList({ tasks, empty }: { tasks: DueTask[]; empty?: string }) {
  const { t } = useI18n();
  if (!tasks.length) return <p className="rounded-2xl border border-dashed border-line p-4 text-ink-3">{empty ?? t("No tasks this week.")}</p>;
  const when = (d: number) =>
    d < 0 ? t("{n} days late", { n: -d }) : d === 0 ? t("Today") : d === 1 ? t("Tomorrow") : t("In {n} days", { n: d });
  return (
    <ul className="space-y-2">
      {tasks.map((k) => (
        <li key={k.key} className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3">
          <span className="text-2xl leading-none" aria-hidden>{KIND_ICON[k.kind]}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 text-sm">
              <span className="font-semibold text-ink-2">{k.crop.icon} {t(k.crop.name)}</span>
              <span className={clsx("font-semibold", k.due < 0 ? "text-danger" : k.due <= 1 ? "text-leaf" : "text-ink-3")}>
                {when(k.due)}
              </span>
            </div>
            <div className="leading-snug">{t(k.text)}</div>
          </div>
          <button
            onClick={() => saveProfile((p) => ({ done: { ...p.done, [k.key]: Date.now() } }))}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border-2 border-leaf/40 text-leaf hover:bg-leaf hover:text-white"
            aria-label={t("Mark done")}
            title={t("Mark done")}
          >
            <Check size={20} />
          </button>
        </li>
      ))}
    </ul>
  );
}
