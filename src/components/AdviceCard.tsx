"use client";

import clsx from "clsx";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Advice } from "@/lib/advisories";
import { useI18n } from "@/lib/i18n";
import { levelStyle } from "./ui";

/** translate string variables too (crop names, stage names, reasons) */
export function useAdviceText() {
  const { t } = useI18n();
  const tv = (v?: Record<string, string | number>) =>
    v ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === "string" ? x.split(", ").map((y) => t(y)).join(", ") : x])) : undefined;
  return (a: Advice) => ({ title: t(a.title, tv(a.vars)), detail: a.detail ? t(a.detail, tv(a.dvars)) : "" });
}

export function AdviceCard({ a }: { a: Advice }) {
  const text = useAdviceText()(a);
  const body = (
    <div className={clsx("flex items-start gap-3 rounded-2xl border p-3.5", levelStyle[a.level])}>
      <span className="text-2xl leading-none" aria-hidden>{a.icon}</span>
      <div className="min-w-0 flex-1">
        <div className="font-bold leading-snug">{text.title}</div>
        {text.detail && <div className="mt-0.5 text-[15px] leading-snug text-ink-2">{text.detail}</div>}
      </div>
      {a.href && <ChevronRight className="mt-0.5 shrink-0 opacity-60" size={20} />}
    </div>
  );
  return a.href ? <Link href={a.href} className="block">{body}</Link> : body;
}
