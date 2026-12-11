"use client";

import clsx from "clsx";
import { useMemo } from "react";
import { AdviceCard } from "@/components/AdviceCard";
import { useWeather } from "@/components/Providers";
import { Card, Page, SectionTitle, Skeleton } from "@/components/ui";
import { sprayAdvice } from "@/lib/advisories";
import { LANGS, useI18n } from "@/lib/i18n";
import { useProfile } from "@/lib/profile";
import {
  dayLabel, hourLabel, nowIndex, rainPast, soilDepletion, sprayHours, todayIdx, wmo,
} from "@/lib/weather";

export default function WeatherPage() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const { w } = useWeather();
  const locale = LANGS.find((l) => l.code === lang)!.speech;

  const spray = useMemo(() => (w ? sprayHours(w, 48) : []), [w]);
  if (!w) return <Page title={t("Weather")}><Skeleton className="h-64" /></Page>;

  const ni = nowIndex(w);
  const ti = todayIdx(w);
  const hours = Array.from({ length: 24 }, (_, k) => ni + k).filter((i) => i < w.hourly.time.length);
  const dep = soilDepletion(w, p.soil);
  const maxRain = Math.max(1, ...w.daily.rain.slice(ti, ti + 7));

  return (
    <Page title={t("Weather")} sub={`${p.place?.label ?? ""} · ${t("7-day farm forecast")}`}>
      <AdviceCard a={sprayAdvice(w)} />

      <SectionTitle>{t("Spray window — next 48 hours")}</SectionTitle>
      <Card>
        <div className="flex h-10 gap-px overflow-hidden rounded-lg" role="img" aria-label={t("Spray window — next 48 hours")}>
          {spray.map((s) => (
            <div
              key={s.i}
              title={`${hourLabel(w.hourly.time[s.i])}: ${s.ok ? t("Good") : t(s.reason!)}`}
              className={clsx("flex-1", s.ok ? "bg-leaf" : s.reason === "Dark" ? "bg-ink/10" : "bg-danger/70")}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-ink-3 num">
          <span>{t("Now")}</span><span>+12h</span><span>+24h</span><span>+36h</span><span>+48h</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-leaf" /> {t("Good to spray")}</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-danger/70" /> {t("Avoid")}</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-ink/10" /> {t("Night")}</span>
        </div>
        <p className="mt-2 text-sm text-ink-2">{t("Good = wind 3–15 km/h, no rain for 6 hours, below 32°C, humidity above 40%.")}</p>
      </Card>

      <SectionTitle>{t("Next 24 hours")}</SectionTitle>
      <div className="scroll-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {hours.map((i) => {
          const c = wmo(w.hourly.code[i], !!w.hourly.isDay[i]);
          return (
            <div key={i} className="flex min-w-[4.5rem] flex-col items-center rounded-xl border border-line bg-card px-2 py-2 text-center num">
              <span className="text-xs text-ink-3">{i === ni ? t("Now") : hourLabel(w.hourly.time[i])}</span>
              <span className="text-2xl" title={t(c.label)}>{c.icon}</span>
              <span className="font-bold">{Math.round(w.hourly.temp[i])}°</span>
              <span className="text-xs text-sky">{w.hourly.pop[i] ?? 0}%</span>
              <span className="text-xs text-ink-3">{Math.round(w.hourly.wind[i])} km/h</span>
            </div>
          );
        })}
      </div>

      <SectionTitle>{t("7 days")}</SectionTitle>
      <Card className="!p-0">
        <ul className="divide-y divide-line">
          {w.daily.time.slice(ti, ti + 7).map((d, k) => {
            const i = ti + k;
            const c = wmo(w.daily.code[i]);
            return (
              <li key={d} className="grid grid-cols-[5.5rem_2rem_1fr_4.5rem] items-center gap-2 px-3 py-2.5 num">
                <span className="font-semibold">{k === 0 ? t("Today") : dayLabel(d, locale)}</span>
                <span className="text-2xl" title={t(c.label)}>{c.icon}</span>
                <span className="flex items-center gap-2">
                  <span className="h-2 rounded-full bg-sky" style={{ width: `${Math.max(4, (w.daily.rain[i] / maxRain) * 100)}%`, opacity: w.daily.rain[i] > 0 ? 1 : 0.15 }} />
                  <span className="whitespace-nowrap text-sm text-sky">{w.daily.rain[i].toFixed(1)} mm · {w.daily.pop[i] ?? 0}%</span>
                </span>
                <span className="text-right"><b>{Math.round(w.daily.tmax[i])}°</b> <span className="text-ink-3">{Math.round(w.daily.tmin[i])}°</span></span>
              </li>
            );
          })}
        </ul>
      </Card>

      <SectionTitle>{t("Soil & water")}</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <div className="text-sm text-ink-3">{t("Soil moisture (root zone)")}</div>
          <div className="mt-2 h-4 overflow-hidden rounded-full bg-soil-soft">
            <div className={clsx("h-full rounded-full", dep > 0.5 ? "bg-danger" : dep > 0.3 ? "bg-mustard" : "bg-sky")} style={{ width: `${Math.round((1 - dep) * 100)}%` }} />
          </div>
          <div className="mt-1 font-bold">
            {dep > 0.5 ? t("Dry — irrigation needed") : dep > 0.3 ? t("Getting dry") : t("Moist — enough water")}
          </div>
          <div className="text-sm text-ink-2 num">{t("Usable water left: {pct}%", { pct: Math.round((1 - dep) * 100) })}</div>
        </Card>
        <Card>
          <div className="text-sm text-ink-3">{t("Crop water use today (ET₀)")}</div>
          <div className="num text-2xl font-bold text-sky">{w.daily.et0[ti]?.toFixed(1)} mm</div>
          <div className="text-sm text-ink-2 num">
            {t("Rain last 3 days: {mm} mm", { mm: rainPast(w, 72).toFixed(1) })} · {t("Soil temp: {t}°C", { t: Math.round(w.hourly.soilT[ni]) })}
          </div>
        </Card>
      </div>

      <p className="mt-6 text-xs text-ink-3">
        {t("Weather data by")} <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0). {t("For official warnings see IMD Mausam / Meghdoot.")}
      </p>
    </Page>
  );
}
