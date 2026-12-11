import { L } from "./l";
import type { Animals } from "./profile";
import { nowIndex, todayIdx, type Weather } from "./weather";

/** Temperature-Humidity Index (NRC 1971) — standard heat-stress index for dairy animals. */
export const thi = (t: number, rh: number) => 1.8 * t + 32 - (0.55 - 0.0055 * rh) * (1.8 * t - 26);

export type StressLevel = "none" | "mild" | "moderate" | "severe" | "danger";
export function thiLevel(v: number): StressLevel {
  if (v < 72) return "none";
  if (v < 79) return "mild";
  if (v < 89) return "moderate";
  if (v < 99) return "severe";
  return "danger";
}

/** highest THI over the next 72 hours and when it happens */
export function heatOutlook(w: Weather) {
  const i0 = nowIndex(w);
  let max = 0, at = i0;
  for (let i = i0; i < Math.min(w.hourly.time.length, i0 + 72); i++) {
    const v = thi(w.hourly.temp[i], w.hourly.rh[i]);
    if (v > max) { max = v; at = i; }
  }
  return { thi: Math.round(max), level: thiLevel(max), time: w.hourly.time[at] };
}

export function coldNight(w: Weather) {
  const t = todayIdx(w);
  return Math.min(...w.daily.tmin.slice(t, t + 3));
}

export const HEAT_ADVICE: Record<Exclude<StressLevel, "none">, string[]> = {
  mild: [L("Keep animals in shade; give cool clean water 4–5 times a day")],
  moderate: [
    L("Keep animals in shade; give cool clean water 4–5 times a day"),
    L("Bathe buffaloes or sprinkle water on cows at noon"),
    L("Feed green fodder and concentrate in the cool morning and evening"),
  ],
  severe: [
    L("Keep animals in shade; give cool clean water 4–5 times a day"),
    L("Bathe buffaloes or sprinkle water on cows at noon"),
    L("Feed green fodder and concentrate in the cool morning and evening"),
    L("Add 50 g salt and mineral mixture daily; milk yield may drop"),
  ],
  danger: [
    L("Keep animals in shade; give cool clean water 4–5 times a day"),
    L("Bathe buffaloes or sprinkle water on cows at noon"),
    L("Heavy panting, drooling or collapse: call the vet or 1962 immediately"),
  ],
};

export type Vaccine = {
  id: string;
  name: string;
  forWhom: string;
  every: number | null; // days between doses; null = once in life
  note: string;
  species: ("cow" | "buffalo" | "goat")[];
};

/** NADCP / state animal husbandry schedules (check with your vet; free under government programmes). */
export const VACCINES: Vaccine[] = [
  { id: "fmd", name: L("Foot and Mouth Disease (FMD / khurpaka-muhpaka)"), forWhom: L("Cattle and buffalo from 4 months"), every: 182, note: L("Every 6 months; free in government drives"), species: ["cow", "buffalo"] },
  { id: "hs", name: L("Haemorrhagic Septicaemia (HS / galghotu)"), forWhom: L("Cattle and buffalo from 6 months"), every: 365, note: L("Every year, before the monsoon (May–June)"), species: ["cow", "buffalo"] },
  { id: "bq", name: L("Black Quarter (BQ / langdi)"), forWhom: L("Cattle and buffalo from 6 months"), every: 365, note: L("Every year, before the monsoon (May–June)"), species: ["cow", "buffalo"] },
  { id: "lsd", name: L("Lumpy Skin Disease (LSD)"), forWhom: L("Cattle from 4 months"), every: 365, note: L("Every year"), species: ["cow"] },
  { id: "brucella", name: L("Brucellosis"), forWhom: L("Female calves aged 4–8 months"), every: null, note: L("Only once in life; free under NADCP"), species: ["cow", "buffalo"] },
  { id: "ppr", name: L("PPR (goat plague)"), forWhom: L("Goats and sheep from 3 months"), every: 1095, note: L("Once every 3 years"), species: ["goat"] },
  { id: "et", name: L("Enterotoxaemia (ET)"), forWhom: L("Goats and sheep"), every: 365, note: L("Every year, before the monsoon"), species: ["goat"] },
  { id: "deworm", name: L("Deworming"), forWhom: L("All animals"), every: 120, note: L("Every 3–4 months; young animals more often"), species: ["cow", "buffalo", "goat"] },
];

export function vaccineDue(v: Vaccine, last: string | undefined, now = new Date()) {
  if (!last) return { status: "unknown" as const, days: 0 };
  if (v.every === null) return { status: "done" as const, days: 0 };
  const due = new Date(last + "T00:00:00").getTime() + v.every * 864e5;
  const days = Math.ceil((due - now.getTime()) / 864e5);
  return { status: days < 0 ? ("overdue" as const) : days <= 21 ? ("soon" as const) : ("ok" as const), days };
}

export const hasAnimals = (a?: Animals) => !!a && a.cow + a.buffalo + a.goat > 0;

export function relevantVaccines(a: Animals) {
  return VACCINES.filter((v) => v.species.some((s) => a[s] > 0));
}
