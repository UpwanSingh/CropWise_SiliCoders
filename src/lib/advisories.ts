import { cropById, kcOn, stageOf, type Crop, type Task } from "./crops";
import { problemsFor, weatherRisk, type Problem } from "./diseases";
import { coldNight, hasAnimals, heatOutlook, relevantVaccines, vaccineDue } from "./livestock";
import { L } from "./l";
import { daysSince, type FieldCrop, type Profile } from "./profile";
import {
  hourLabel, rainNext, soilDepletion, sprayBlocker, sprayWindows, todayIdx, type Weather,
} from "./weather";

export type Level = "good" | "info" | "warn" | "danger";
export type Advice = {
  id: string;
  level: Level;
  icon: string;
  title: string;
  vars?: Record<string, string | number>;
  detail?: string;
  dvars?: Record<string, string | number>;
  cropId?: string;
  href?: string;
  speak?: boolean;
};

/** "2026-12-13" -> "13/12" (numeric so it reads the same in every language) */
const shortDate = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

const ORDER: Record<Level, number> = { danger: 0, warn: 1, good: 2, info: 3 };

export function sprayAdvice(w: Weather): Advice {
  const wins = sprayWindows(w, 48);
  const first = wins[0];
  const nowI = w.hourly.time.findIndex((t) => t.slice(0, 13) === w.current.time.slice(0, 13));
  if (first && first.start <= nowI) {
    return {
      id: "spray", level: "good", icon: "💨", title: L("Good time to spray now"),
      detail: L("Calm wind and no rain expected until {end}."),
      dvars: { end: hourLabel(w.hourly.time[first.end + 1] ?? w.hourly.time[first.end]) }, href: "/weather",
    };
  }
  if (first) {
    const day = w.hourly.time[first.start].slice(0, 10) === w.current.time.slice(0, 10) ? L("today") : L("tomorrow");
    return {
      id: "spray", level: "info", icon: "💨", title: L("Best spray time: {day} {start}–{end}"),
      vars: { day, start: hourLabel(w.hourly.time[first.start]), end: hourLabel(w.hourly.time[first.end + 1] ?? w.hourly.time[first.end]) },
      detail: L("Not now: {reason}."), dvars: { reason: sprayBlocker(w, 6) }, href: "/weather",
    };
  }
  return {
    id: "spray", level: "warn", icon: "🚫", title: L("Do not spray in the next 2 days"),
    detail: L("Main reason: {reason}. Sprays now will wash off or drift."), dvars: { reason: sprayBlocker(w, 48) }, href: "/weather",
  };
}

export function irrigationAdvice(w: Weather, p: Profile, fc: FieldCrop, crop: Crop): Advice | null {
  const day = daysSince(fc.sownOn);
  if (day < 0 || day > crop.days) return null;
  if (crop.id === "paddy") {
    const r = rainNext(w, 48);
    return r >= 20
      ? { id: `irr-${fc.id}`, level: "info", icon: "🌧️", cropId: crop.id, title: L("{crop}: rain will keep water in the field"), vars: { crop: crop.name }, detail: L("Strengthen bunds to hold rain water.") }
      : { id: `irr-${fc.id}`, level: "info", icon: "💧", cropId: crop.id, title: L("{crop}: keep 2–5 cm water standing"), vars: { crop: crop.name }, detail: L("Refill when water disappears from the surface.") };
  }
  // a critical irrigation from the plan that is due/overdue and not ticked off beats the soil model
  const missed = crop.tasks
    .map((k, i) => ({ k, i }))
    .find(({ k, i }) => k.kind === "irrigate" && k.day <= day && day - k.day <= 14 && !p.done[`${fc.id}:${i}`]);
  const ti0 = todayIdx(w);
  const rain3d = w.daily.rain.slice(ti0, ti0 + 3).reduce((a, b) => a + (b || 0), 0);
  if (missed && rain3d < 15) {
    return {
      id: `irr-${fc.id}`, level: "danger", icon: "💧", cropId: crop.id, href: "/crops",
      title: day === missed.k.day ? L("{crop}: irrigation due today") : L("{crop}: irrigation was due {n} days ago — not marked done"),
      vars: { crop: crop.name, n: day - missed.k.day },
      detail: missed.k.text, speak: true,
    };
  }
  const t = todayIdx(w);
  const kc = kcOn(crop, day);
  const et3 = w.daily.et0.slice(t, t + 3).reduce((a, b) => a + (b || 0), 0) * kc;
  const rain3 = w.daily.rain.slice(t, t + 3).reduce((a, b) => a + (b || 0), 0);
  const dep = soilDepletion(w, p.soil);
  const critical = crop.tasks.find((k) => k.kind === "irrigate" && Math.abs(k.day - day) <= 4);
  const mm = Math.max(0, Math.round(et3 - rain3 * 0.8));
  if (rain3 >= 15) {
    return {
      id: `irr-${fc.id}`, level: "good", icon: "🌧️", cropId: crop.id, title: L("{crop}: skip irrigation, {mm} mm rain expected"),
      vars: { crop: crop.name, mm: Math.round(rain3) }, detail: L("Save water and diesel; check again after the rain."),
    };
  }
  if (dep >= 0.5 || (critical && dep >= 0.3)) {
    return {
      id: `irr-${fc.id}`, level: critical ? "danger" : "warn", icon: "💧", cropId: crop.id,
      title: L("{crop}: irrigate in the next 1–2 days"), vars: { crop: crop.name },
      detail: critical ? critical.text : L("Soil has lost about {pct}% of usable water. Crop will use about {mm} mm in 3 days."),
      dvars: { pct: Math.round(dep * 100), mm },
    };
  }
  return {
    id: `irr-${fc.id}`, level: "good", icon: "✅", cropId: crop.id, title: L("{crop}: soil moisture is fine"),
    vars: { crop: crop.name }, detail: L("No irrigation needed today. Crop uses about {mm} mm in 3 days."), dvars: { mm },
  };
}

export function weatherAlerts(w: Weather, p: Profile): Advice[] {
  const out: Advice[] = [];
  const t = todayIdx(w);
  const days = w.daily.time.slice(t, t + 3).map((_, k) => t + k);
  const rain48 = rainNext(w, 48);
  if (rain48 >= 64.5) {
    out.push({ id: "rain", level: "danger", icon: "⛈️", title: L("Very heavy rain ({mm} mm) in 2 days"), vars: { mm: Math.round(rain48) },
      detail: L("Open drainage channels, move harvested produce to cover, postpone fertilizer and sprays."), speak: true });
  } else if (rain48 >= 20) {
    out.push({ id: "rain", level: "warn", icon: "🌧️", title: L("Heavy rain ({mm} mm) in 2 days"), vars: { mm: Math.round(rain48) },
      detail: L("Postpone urea and pesticide sprays; cover harvested crop.") });
  }
  // damage already happened? PMFBY needs a report within 72 hours
  const ni = w.hourly.time.findIndex((x) => x.slice(0, 13) === w.current.time.slice(0, 13));
  const past = Array.from({ length: 48 }, (_, k) => ni - 1 - k).filter((i) => i >= 0);
  const pastRain = past.reduce((a, i) => a + (w.hourly.rain[i] || 0), 0);
  const hail = past.some((i) => w.hourly.code[i] === 96 || w.hourly.code[i] === 99);
  if ((pastRain >= 50 || hail) && p.crops.length) {
    out.push({
      id: "claim", level: "danger", icon: hail ? "🧊" : "🌊", href: "/claim",
      title: hail ? L("Hail in the last 2 days — is your crop damaged?") : L("{mm} mm rain in 2 days — is your crop damaged?"),
      vars: { mm: Math.round(pastRain) },
      detail: L("Report crop loss within 72 hours to get insurance. Tap to take photos and report."),
    });
  }

  const frostDay = days.find((d) => w.daily.tmin[d] <= 4);
  if (frostDay !== undefined) {
    const sensitive = p.crops.map((c) => cropById(c.cropId)).filter((c) => c?.frostRisk).map((c) => c!.name);
    out.push({
      id: "frost", level: w.daily.tmin[frostDay] <= 2 ? "danger" : "warn", icon: "🥶",
      title: L("Frost risk: {t}°C on {day}"), vars: { t: Math.round(w.daily.tmin[frostDay]), day: shortDate(w.daily.time[frostDay]) },
      detail: sensitive.length
        ? L("Protect {crops}: give light irrigation in the evening and make smoke on the field edge at night.")
        : L("Give light irrigation in the evening; cover nursery beds."),
      dvars: { crops: sensitive.join(", ") }, speak: true,
    });
  }
  const hot = days.find((d) => w.daily.tmax[d] >= 40);
  if (hot !== undefined) {
    out.push({ id: "heat", level: "warn", icon: "🔥", title: L("Heatwave: {t}°C"), vars: { t: Math.round(w.daily.tmax[hot]) },
      detail: L("Irrigate in the evening, avoid field work from 12 to 4 pm, give animals shade and water.") });
  }
  for (const fc of p.crops) {
    const c = cropById(fc.cropId);
    if (!c?.heatLimit) continue;
    const d = daysSince(fc.sownOn);
    if (d < c.heatLimit.from || d > c.heatLimit.to) continue;
    const day = days.find((k) => w.daily.tmax[k] >= c.heatLimit!.maxC);
    if (day !== undefined && !out.some((a) => a.id === `hs-${fc.id}`)) {
      out.push({ id: `hs-${fc.id}`, level: "warn", icon: "🌡️", cropId: c.id,
        title: L("{crop}: heat stress at {stage}"), vars: { crop: c.name, stage: stageOf(c, d).name },
        detail: L("Above {t}°C grain filling shortens. Give a light irrigation to cool the crop."), dvars: { t: c.heatLimit.maxC } });
    }
  }
  const gust = Math.max(...w.daily.windMax.slice(t, t + 2));
  if (gust >= 40) {
    out.push({ id: "wind", level: "warn", icon: "🌬️", title: L("Strong wind up to {v} km/h"), vars: { v: Math.round(gust) },
      detail: L("Do not irrigate tall crops before the wind (they may fall). Tie sugarcane and support banana or vegetables.") });
  }
  return out;
}

/** crops near maturity: find the next 3 dry days to cut and dry the crop */
export function harvestAdvice(w: Weather, p: Profile): Advice[] {
  const out: Advice[] = [];
  const t = todayIdx(w);
  const dry = (i: number) => (w.daily.rain[i] ?? 0) < 1 && (w.daily.pop[i] ?? 0) < 40;
  for (const fc of p.crops) {
    const c = cropById(fc.cropId);
    if (!c) continue;
    const d = daysSince(fc.sownOn);
    if (d < c.days - 10 || d > c.days + 20) continue;
    let start = -1;
    for (let i = t; i + 2 < w.daily.time.length; i++) {
      if (dry(i) && dry(i + 1) && dry(i + 2)) { start = i; break; }
    }
    const rainSoon = [t, t + 1, t + 2].find((i) => !dry(i));
    if (start === t) {
      out.push({ id: `hv-${fc.id}`, level: "good", icon: "🌾", cropId: c.id,
        title: L("{crop}: good dry days to harvest from today"), vars: { crop: c.name },
        detail: L("3 or more dry days ahead — cut, dry and thresh without rain damage.") });
    } else if (start > t) {
      out.push({ id: `hv-${fc.id}`, level: "warn", icon: "🌾", cropId: c.id,
        title: L("{crop}: wait to harvest until {day}"), vars: { crop: c.name, day: shortDate(w.daily.time[start]) },
        detail: rainSoon !== undefined ? L("Rain expected on {day}. Do not cut now; if already cut, cover the crop.") : L("Dry spell starts then."),
        dvars: { day: rainSoon !== undefined ? shortDate(w.daily.time[rainSoon]) : "" } });
    } else {
      out.push({ id: `hv-${fc.id}`, level: "warn", icon: "🌧️", cropId: c.id,
        title: L("{crop}: no 3 dry days this week for harvest"), vars: { crop: c.name },
        detail: L("Harvest in short dry gaps and keep tarpaulin ready to cover the cut crop.") });
    }
  }
  return out;
}

export function animalAlerts(w: Weather, p: Profile): Advice[] {
  const a = p.animals;
  if (!hasAnimals(a)) return [];
  const out: Advice[] = [];
  const h = heatOutlook(w);
  if (h.level !== "none" && h.level !== "mild") {
    out.push({ id: "thi", level: h.level === "moderate" ? "warn" : "danger", icon: "🐄", href: "/animals",
      title: L("Heat stress for your animals (THI {v})"), vars: { v: h.thi },
      detail: L("Shade, cool water 4–5 times a day, bathe buffaloes at noon.") });
  }
  if (a.goat + a.cow + a.buffalo > 0 && coldNight(w) <= 5) {
    out.push({ id: "cold-animals", level: "info", icon: "🐐", href: "/animals",
      title: L("Cold nights: keep young animals warm"), detail: L("Dry bedding, cover with jute sacks, lukewarm water.") });
  }
  const due = relevantVaccines(a).map((v) => ({ v, d: vaccineDue(v, a.vacc?.[v.id]) })).filter((x) => x.d.status === "overdue" || x.d.status === "soon");
  if (due.length) {
    out.push({ id: "vacc", level: due.some((x) => x.d.status === "overdue") ? "warn" : "info", icon: "💉", href: "/animals",
      title: L("Animal vaccination due: {list}"), vars: { list: due.map((x) => x.v.name).join(", ") },
      detail: L("Ask the village vet or call 1962.") });
  }
  return out;
}

export function diseaseAlerts(w: Weather, p: Profile): (Advice & { problem: Problem })[] {
  const out: (Advice & { problem: Problem })[] = [];
  const seen = new Set<string>();
  for (const fc of p.crops) {
    const c = cropById(fc.cropId);
    if (!c) continue;
    const d = daysSince(fc.sownOn);
    if (d < 0 || d > c.days) continue;
    for (const pr of problemsFor(c.id)) {
      if (seen.has(pr.id)) continue;
      const r = weatherRisk(pr, w);
      if (r.level === "low") continue;
      seen.add(pr.id);
      out.push({
        id: `dz-${pr.id}`, level: r.level === "high" ? "warn" : "info", icon: "🦠", cropId: c.id, problem: pr,
        title: r.level === "high" ? L("High risk of {name}") : L("Watch for {name}"),
        vars: { name: pr.name, crop: c.name },
        detail: L("Weather has suited it for {h} hours over these 4 days. Check your {crop} field and prevent early."),
        dvars: { h: r.hours, crop: c.name }, href: `/doctor?problem=${pr.id}`,
      });
    }
  }
  // most suitable hours first
  return out.sort((a, b) => Number(b.dvars?.h ?? 0) - Number(a.dvars?.h ?? 0));
}

export type DueTask = Task & { fc: FieldCrop; crop: Crop; key: string; due: number };

/** tasks from 7 days ago to 7 days ahead that are not ticked off */
export function dueTasks(p: Profile, ahead = 7, behind = 7): DueTask[] {
  const out: DueTask[] = [];
  for (const fc of p.crops) {
    const c = cropById(fc.cropId);
    if (!c) continue;
    const d = daysSince(fc.sownOn);
    c.tasks.forEach((t, i) => {
      const key = `${fc.id}:${i}`;
      const due = t.day - d;
      if (due >= -behind && due <= ahead && !p.done[key]) out.push({ ...t, fc, crop: c, key, due });
    });
  }
  return out.sort((a, b) => a.due - b.due);
}

export function todayAdvice(w: Weather, p: Profile): Advice[] {
  const alerts = [...weatherAlerts(w, p), ...harvestAdvice(w, p), ...animalAlerts(w, p)];
  const irrigation: Advice[] = [];
  for (const fc of p.crops) {
    const c = cropById(fc.cropId);
    if (!c) continue;
    const a = irrigationAdvice(w, p, fc, c);
    if (a) irrigation.push(a);
  }
  const dz = diseaseAlerts(w, p);
  const shownDz: Advice[] = dz.slice(0, 2);
  if (dz.length > 2) {
    shownDz.push({
      id: "dz-more", level: "info", icon: "🔍", href: "/doctor",
      title: L("{n} more pest and disease risks to watch"), vars: { n: dz.length - 2 },
      detail: "{list}", dvars: { list: dz.slice(2).map((d) => d.problem.name).join(", ") },
    });
  }
  const urgent = [...alerts, ...irrigation].filter((a) => a.level === "danger" || a.level === "warn");
  const calm = [...alerts, ...irrigation].filter((a) => a.level === "good" || a.level === "info");
  return [
    ...urgent.sort((a, b) => ORDER[a.level] - ORDER[b.level]),
    sprayAdvice(w),
    ...shownDz,
    ...calm,
  ];
}
