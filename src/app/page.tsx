"use client";

import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { AdviceCard, useAdviceText } from "@/components/AdviceCard";
import { useWeather } from "@/components/Providers";
import { TaskList } from "@/components/TaskList";
import { Card, SectionTitle, Share, Skeleton, Speak } from "@/components/ui";
import { dueTasks, todayAdvice } from "@/lib/advisories";
import { cropById, stageOf } from "@/lib/crops";
import { L, LANGS, useI18n } from "@/lib/i18n";
import { daysSince, useHydrated, useProfile } from "@/lib/profile";
import { nextDeadline, SCHEMES } from "@/lib/schemes";
import { todayIdx, wmo } from "@/lib/weather";

const TILES = [
  { href: "/doctor", icon: "📷", label: L("Check sick plant") },
  { href: "/mandi", icon: "₹", label: L("Mandi prices") },
  { href: "/ask", icon: "🎙️", label: L("Ask by voice") },
  { href: "/tools/fertilizer", icon: "🧪", label: L("Fertilizer dose") },
  { href: "/tools/profit", icon: "📊", label: L("Profit per acre") },
  { href: "/recommend", icon: "🌱", label: L("What to sow next") },
  { href: "/schemes", icon: "🏛️", label: L("Schemes for me") },
  { href: "/claim", icon: "🧊", label: L("Crop damaged?") },
  { href: "/diary", icon: "📒", label: L("Farm diary") },
  { href: "/animals", icon: "🐄", label: L("My animals") },
  { href: "/help", icon: "📞", label: L("Helplines") },
];

export default function Today() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const hydrated = useHydrated();
  const { w, loading, online, refresh, error } = useWeather();
  const text = useAdviceText();
  const locale = LANGS.find((l) => l.code === lang)!.speech;

  const advice = useMemo(() => (w ? todayAdvice(w, p) : []), [w, p]);
  const tasks = useMemo(() => dueTasks(p, 7, 10), [p]);
  const pmfby = SCHEMES.find((s) => s.id === "pmfby")!;
  const deadline = pmfby.deadline!.map((d) => ({ ...d, ...nextDeadline(d.md) })).sort((a, b) => a.days - b.days)[0];

  if (!hydrated) return <div className="mx-auto max-w-3xl p-4"><Skeleton className="h-48" /></div>;

  const cur = w ? wmo(w.current.code, w.current.isDay) : null;
  const ti = w ? todayIdx(w) : 0;
  const summary = [
    t("Today's advice for {place}.", { place: p.place?.label ?? "" }),
    w ? `${t(cur!.label)}, ${Math.round(w.current.temp)}°C.` : "",
    ...advice.slice(0, 5).map((a) => { const x = text(a); return `${x.title}. ${x.detail}`; }),
  ].join(" ");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4 lg:pb-12">
      {/* Signature: today's verdict panel */}
      <section className="relative overflow-hidden rounded-3xl bg-leaf p-5 text-white">
        <svg className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 opacity-15" viewBox="0 0 100 100" aria-hidden>
          {Array.from({ length: 7 }).map((_, i) => (
            <path key={i} d={`M${20 + i * 10} 100 C ${18 + i * 10} 60, ${30 + i * 9} 40, ${24 + i * 10} 0`} stroke="#f2b705" strokeWidth="3" fill="none" />
          ))}
        </svg>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-mustard px-3 py-0.5 text-sm font-bold text-ink">
              {new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}
            </span>
            <h1 className="mt-2 text-[1.9rem] font-extrabold leading-tight">{t("What to do today")}</h1>
            <p className="text-white/80">{p.place?.label}{p.place?.district ? `, ${p.place.district}` : ""}</p>
          </div>
          {w && (
            <div className="text-right">
              <div className="text-4xl" aria-hidden>{cur!.icon}</div>
              <div className="num text-3xl font-bold">{Math.round(w.current.temp)}°</div>
            </div>
          )}
        </div>
        {w && (
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-white/90 num">
            <span>{t(cur!.label)}</span>
            <span>↑{Math.round(w.daily.tmax[ti])}° ↓{Math.round(w.daily.tmin[ti])}°</span>
            <span>💧 {w.current.rh}%</span>
            <span>🌬️ {Math.round(w.current.wind)} km/h</span>
            <span>🌧️ {w.daily.rain[ti].toFixed(1)} mm</span>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Speak text={summary} label={t("Listen to today's advice")} className="!bg-mustard !text-ink" />
          <Share text={summary} className="!bg-white/15 !text-white" />
          <button
            onClick={refresh}
            disabled={!online || loading}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/15 px-3 text-sm font-semibold disabled:opacity-50"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} /> {t("Refresh")}
          </button>
          {w && (
            <span className="text-xs text-white/70">
              {t("Updated {time}", { time: new Date(w.fetchedAt).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }) })}
            </span>
          )}
        </div>
      </section>

      {!w && (
        <div className="mt-4 space-y-2">
          {error && !online ? (
            <Card>{t("You are offline. Connect once to load weather for your farm.")}</Card>
          ) : (
            <>
              <Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" />
            </>
          )}
        </div>
      )}

      {advice.length > 0 && (
        <div className="mt-4 space-y-2">
          {advice.map((a) => <AdviceCard key={a.id} a={a} />)}
        </div>
      )}

      {deadline.days <= 45 && (
        <Link href="/schemes#pmfby" className="mt-3 flex items-center gap-3 rounded-2xl border border-mustard bg-mustard-soft p-3.5">
          <span className="text-2xl">🛡️</span>
          <div className="flex-1">
            <div className="font-bold">{t("Crop insurance: {n} days left", { n: deadline.days })}</div>
            <div className="text-[15px] text-ink-2">{t(deadline.label)} · {deadline.date.toLocaleDateString(locale, { day: "numeric", month: "short" })}. {t("Premium is only 1.5% for rabi crops.")}</div>
          </div>
        </Link>
      )}

      <SectionTitle right={<Link href="/crops" className="font-semibold text-leaf">{t("Plan")}</Link>}>{t("My crops")}</SectionTitle>
      {p.crops.length === 0 ? (
        <Link href="/crops" className="block rounded-2xl border border-dashed border-leaf/40 bg-card p-4 text-leaf">
          + {t("Add your crop to get a daily plan and alerts")}
        </Link>
      ) : (
        <div className="scroll-x -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {p.crops.map((fc) => {
            const c = cropById(fc.cropId);
            if (!c) return null;
            const d = daysSince(fc.sownOn);
            const pct = Math.min(100, Math.max(0, (d / c.days) * 100));
            return (
              <Link key={fc.id} href={`/crops#${fc.id}`} className="min-w-64 snap-start rounded-2xl border border-line bg-card p-4">
                <div className="flex items-center gap-2">
                  <span className="text-3xl">{c.icon}</span>
                  <div>
                    <div className="font-bold">{t(c.name)}</div>
                    <div className="text-sm text-ink-3 num">{fc.acres} {t("acres")}</div>
                  </div>
                </div>
                <div className="mt-3 text-sm text-ink-2">
                  {d < 0 ? t("Sowing in {n} days", { n: -d }) : d > c.days ? t("Ready for harvest") : t("Day {n} · {stage}", { n: d, stage: t(stageOf(c, d).name) })}
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-leaf-soft">
                  <div className="h-full rounded-full bg-leaf" style={{ width: `${pct}%` }} />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {p.crops.length > 0 && (
        <>
          <SectionTitle>{t("Tasks this week")}</SectionTitle>
          <TaskList tasks={tasks} />
        </>
      )}

      <SectionTitle>{t("Quick help")}</SectionTitle>
      <div className="grid grid-cols-4 gap-2">
        {TILES.map((x) => (
          <Link key={x.href} href={x.href} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-card p-2 text-center text-[13.5px] font-semibold leading-tight hover:border-leaf/40">
            <span className="text-2xl font-bold text-leaf">{x.icon}</span>
            {t(x.label)}
          </Link>
        ))}
      </div>

      <p className="mt-8 text-center text-xs text-ink-3">
        {t("Weather data by")} <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0) · {t("General guidance — follow your state's package of practices and product labels.")}
      </p>
    </div>
  );
}
