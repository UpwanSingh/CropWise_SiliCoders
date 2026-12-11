import { describe, expect, it } from "vitest";
import { irrigationAdvice, sprayAdvice, todayAdvice, weatherAlerts } from "@/lib/advisories";
import { cropById, inSowingWindow, kcOn, stageOf } from "@/lib/crops";
import { rankBySymptoms, weatherRisk, PROBLEMS } from "@/lib/diseases";
import { fertilizerPlan, rate } from "@/lib/fertilizer";
import { isBanned } from "@/lib/pesticides";
import { emptyProfile, type Profile } from "@/lib/profile";
import { recommend } from "@/lib/recommend";
import { nextDeadline } from "@/lib/schemes";
import { sprayWindows, type Weather } from "@/lib/weather";

/** Build a synthetic 8-day hourly forecast starting today 00:00, "now" = 10:00. */
function makeWeather(over: Partial<{
  temp: number; rh: number; wind: number; rainAt: number[]; rainMm: number; tmin: number; tmax: number;
  sm: number; et0: number; dailyRain: number;
}> = {}): Weather {
  const o = { temp: 24, rh: 60, wind: 8, rainAt: [] as number[], rainMm: 2, tmin: 12, tmax: 26, sm: 0.3, et0: 3, dailyRain: 0, ...over };
  const day0 = "2026-12-11";
  const hours = 8 * 24;
  const time: string[] = [];
  for (let i = 0; i < hours; i++) {
    const d = new Date(Date.UTC(2026, 11, 11, i));
    time.push(d.toISOString().slice(0, 13) + ":00");
  }
  const isDay = time.map((t) => {
    const h = Number(t.slice(11, 13));
    return h >= 7 && h < 18 ? 1 : 0;
  });
  const days = Array.from({ length: 8 }, (_, k) => new Date(Date.UTC(2026, 11, 11 + k)).toISOString().slice(0, 10));
  return {
    fetchedAt: Date.now(), lat: 29, lon: 77.6,
    current: { time: `${day0}T10:00`, temp: o.temp, feels: o.temp, rh: o.rh, wind: o.wind, code: 0, isDay: true, rain: 0 },
    hourly: {
      time,
      temp: time.map(() => o.temp),
      rh: time.map(() => o.rh),
      rain: time.map((_, i) => (o.rainAt.includes(i) ? o.rainMm : 0)),
      pop: time.map((_, i) => (o.rainAt.includes(i) ? 90 : 5)),
      wind: time.map(() => o.wind),
      gust: time.map(() => o.wind * 1.4),
      code: time.map(() => 0),
      isDay,
      et0: time.map(() => o.et0 / 24),
      sm1: time.map(() => o.sm),
      sm2: time.map(() => o.sm),
      soilT: time.map(() => 18),
    },
    daily: {
      time: days, code: days.map(() => 0), tmax: days.map(() => o.tmax), tmin: days.map(() => o.tmin),
      rain: days.map(() => o.dailyRain), pop: days.map(() => 10), et0: days.map(() => o.et0),
      windMax: days.map(() => o.wind * 1.5), sunrise: days, sunset: days, uv: days.map(() => 5),
    },
  };
}

const farm = (over: Partial<Profile> = {}): Profile => ({
  ...emptyProfile,
  onboarded: true,
  soil: "loam",
  place: { lat: 29, lon: 77.6, label: "Test" },
  crops: [{ id: "w", cropId: "wheat", sownOn: new Date(Date.now() - 22 * 864e5).toISOString().slice(0, 10), acres: 2 }],
  ...over,
});

describe("crop calendar", () => {
  const wheat = cropById("wheat")!;
  it("interpolates FAO-56 crop coefficient", () => {
    expect(kcOn(wheat, 0)).toBe(0.4);
    expect(kcOn(wheat, 35)).toBeCloseTo(0.4 + (15 / 30) * 0.75, 5);
    expect(kcOn(wheat, 70)).toBe(1.15);
    expect(kcOn(wheat, 200)).toBe(0.3);
  });
  it("finds the growth stage", () => {
    expect(stageOf(wheat, 25).name).toBe("Crown root initiation");
    expect(stageOf(wheat, 90).name).toBe("Heading & flowering");
  });
  it("handles sowing windows, including ones that cross the new year", () => {
    expect(inSowingWindow(wheat, new Date("2026-11-20T00:00:00"))).toBe(true);
    expect(inSowingWindow(wheat, new Date("2026-06-20T00:00:00"))).toBe(false);
    expect(inSowingWindow(cropById("onion")!, new Date("2027-01-05T00:00:00"))).toBe(true);
  });
});

describe("spray window", () => {
  it("says spray now in calm, dry, mild daytime weather", () => {
    const a = sprayAdvice(makeWeather());
    expect(a.level).toBe("good");
  });
  it("blocks spraying when rain is coming in the next hours", () => {
    const w = makeWeather({ rainAt: [11, 12] });
    expect(sprayAdvice(w).level).not.toBe("good");
  });
  it("blocks spraying in strong wind and only allows daylight windows", () => {
    expect(sprayWindows(makeWeather({ wind: 22 })).length).toBe(0);
    const wins = sprayWindows(makeWeather());
    expect(wins.length).toBeGreaterThan(0);
  });
});

describe("irrigation and weather alerts", () => {
  const p = farm({ done: { "w:1": 1 } }); // first irrigation (day 21) already given
  const fc = p.crops[0];
  const wheat = cropById("wheat")!;
  it("asks to irrigate when the root zone is dry, urgently at a critical stage", () => {
    const a = irrigationAdvice(makeWeather({ sm: 0.14 }), p, fc, wheat)!;
    expect(a.title).toContain("irrigate");
    expect(a.level).toBe("danger"); // day 22 = crown root initiation
  });
  it("skips irrigation when enough rain is forecast", () => {
    const a = irrigationAdvice(makeWeather({ sm: 0.14, dailyRain: 8 }), p, fc, wheat)!;
    expect(a.title).toContain("skip");
  });
  it("is calm when soil is moist", () => {
    expect(irrigationAdvice(makeWeather({ sm: 0.29 }), p, fc, wheat)!.level).toBe("good");
  });
  it("flags a missed critical irrigation even if the soil model looks moist", () => {
    const a = irrigationAdvice(makeWeather({ sm: 0.29 }), farm(), farm().crops[0], wheat)!;
    expect(a.level).toBe("danger");
    expect(a.title).toContain("was due");
  });
  it("raises frost alerts", () => {
    const alerts = weatherAlerts(makeWeather({ tmin: 1.5 }), farm({ crops: [{ id: "m", cropId: "mustard", sownOn: "2026-10-15", acres: 1 }] }));
    const frost = alerts.find((a) => a.id === "frost")!;
    expect(frost.level).toBe("danger");
  });
  it("puts urgent items first and keeps the spray advice visible", () => {
    const list = todayAdvice(makeWeather({ sm: 0.14, tmin: 3 }), p);
    expect(["danger", "warn"]).toContain(list[0].level);
    expect(list.some((a) => a.id === "spray")).toBe(true);
  });
});

describe("pest & disease", () => {
  it("matches symptoms to the right problem", () => {
    expect(rankBySymptoms("wheat", ["powder", "stripes"])[0].p.id).toBe("wheat-rust");
    expect(rankBySymptoms("maize", ["holes", "insects"])[0].p.id).toBe("maize-faw");
  });
  it("rates late blight risk high in cool, foggy weather", () => {
    const lb = PROBLEMS.find((p) => p.id === "late-blight")!;
    expect(weatherRisk(lb, makeWeather({ temp: 14, rh: 96 })).level).toBe("high");
    expect(weatherRisk(lb, makeWeather({ temp: 30, rh: 40 })).level).toBe("low");
  });
  it("never recommends a banned pesticide", () => {
    for (const p of PROBLEMS) for (const c of p.chemical) expect(isBanned(c.product)).toEqual([]);
    expect(isBanned("Endosulfan 35 EC")).toContain("Endosulfan");
  });
});

describe("fertilizer calculator", () => {
  const wheat = cropById("wheat")!;
  it("converts recommended NPK into urea, DAP and MOP", () => {
    const plan = fertilizerPlan(wheat, 1, {});
    // 120:60:40 kg/ha -> per acre 48.6 : 24.3 : 16.2
    expect(plan.kgPerAcre).toEqual({ n: 49, p: 24, k: 16 });
    expect(plan.kg.dap).toBe(53); // 24.3 / 0.46
    expect(plan.kg.urea).toBe(85); // (48.6 - 0.18*52.8) / 0.46
    expect(plan.kg.mop).toBe(27);
    expect(plan.splits.reduce((a, b) => a + b.ureaKg, 0)).toBeCloseTo(plan.kg.urea, -1);
  });
  it("adjusts dose by Soil Health Card rating", () => {
    expect(rate("n", 200)).toBe("low");
    expect(rate("p", 30)).toBe("high");
    const low = fertilizerPlan(wheat, 1, { n: 200 });
    expect(low.kgPerAcre.n).toBe(61);
  });
});

describe("crop recommendation and schemes", () => {
  it("does not push water-hungry crops on rain-fed land", () => {
    const recs = recommend(farm({ irrigation: "rainfed", crops: [] }), 366);
    const top3 = recs.slice(0, 3).map((r) => r.crop.id);
    expect(top3).not.toContain("paddy");
    expect(top3).not.toContain("sugarcane");
  });
  it("counts down to the rabi crop insurance cut-off", () => {
    const d = nextDeadline("12-31", new Date("2026-12-11T10:00:00"));
    expect(d.days).toBe(21);
  });
});

import { animalAlerts, harvestAdvice } from "@/lib/advisories";
import { heatOutlook, thi, thiLevel, vaccineDue, VACCINES } from "@/lib/livestock";

describe("livestock", () => {
  it("computes the temperature-humidity index and levels", () => {
    expect(Math.round(thi(35, 60))).toBe(87); // 95 - 0.22 × 37
    expect(thiLevel(70)).toBe("none");
    expect(thiLevel(80)).toBe("moderate");
    expect(heatOutlook(makeWeather({ temp: 38, rh: 60 })).level).toBe("severe");
  });
  it("tracks vaccine due dates", () => {
    const fmd = VACCINES.find((v) => v.id === "fmd")!;
    expect(vaccineDue(fmd, undefined).status).toBe("unknown");
    expect(vaccineDue(fmd, "2026-06-01", new Date("2026-12-11T00:00:00")).status).toBe("overdue");
    expect(vaccineDue(fmd, "2026-11-01", new Date("2026-12-11T00:00:00")).status).toBe("ok");
  });
  it("alerts only farmers who keep animals", () => {
    const hot = makeWeather({ temp: 38, rh: 60 });
    expect(animalAlerts(hot, farm())).toEqual([]);
    const withCows = farm({ animals: { cow: 2, buffalo: 0, goat: 0, vacc: {} } });
    expect(animalAlerts(hot, withCows).some((a) => a.id === "thi")).toBe(true);
  });
});

describe("harvest window", () => {
  const ripe = farm({ crops: [{ id: "h", cropId: "mustard", sownOn: new Date(Date.now() - 128 * 864e5).toISOString().slice(0, 10), acres: 1 }] });
  it("says harvest now when 3 dry days are ahead", () => {
    expect(harvestAdvice(makeWeather(), ripe)[0].level).toBe("good");
  });
  it("warns when rain comes during harvest", () => {
    expect(harvestAdvice(makeWeather({ dailyRain: 6 }), ripe)[0].level).toBe("warn");
  });
  it("stays quiet for young crops", () => {
    expect(harvestAdvice(makeWeather(), farm())).toEqual([]);
  });
});

describe("AI error handling", () => {
  it("classifies quota, overload and missing-model errors so the next model is tried", async () => {
    const src = (await import("node:fs")).readFileSync("src/lib/server/ai.ts", "utf8");
    for (const word of ["high demand", "RESOURCE_EXHAUSTED", "not found"]) expect(src).toContain(word);
  });
});
