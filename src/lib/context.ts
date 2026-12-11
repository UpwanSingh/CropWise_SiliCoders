import { sprayAdvice } from "./advisories";
import { cropById, stageOf } from "./crops";
import { daysSince, type Profile } from "./profile";
import { soilDepletion, todayIdx, wmo, type Weather } from "./weather";

/** Compact farm context sent with each AI question so answers are specific to this farmer. */
export function farmContext(p: Profile, w: Weather | null) {
  const lines: string[] = [];
  lines.push(`Today: ${new Date().toDateString()}`);
  if (p.place) lines.push(`Location: ${[p.place.label, p.place.district, p.place.state].filter(Boolean).join(", ")} (lat ${p.place.lat.toFixed(2)}, lon ${p.place.lon.toFixed(2)})`);
  lines.push(`Land: ${p.landAcres} acres; water source: ${p.irrigation}; soil type: ${p.soil}`);
  const card = Object.entries(p.soilCard).filter(([, v]) => v !== undefined);
  if (card.length) lines.push(`Soil health card: ${card.map(([k, v]) => `${k}=${v}`).join(", ")}`);
  for (const fc of p.crops) {
    const c = cropById(fc.cropId);
    if (!c) continue;
    const d = daysSince(fc.sownOn);
    lines.push(`Crop: ${c.name} on ${fc.acres} acres, sown ${fc.sownOn} (day ${d} of ~${c.days}), stage: ${d < 0 ? "not sown yet" : stageOf(c, d).name}`);
  }
  if (w) {
    const t = todayIdx(w);
    const days = w.daily.time.slice(t, t + 5).map((d, k) => {
      const i = t + k;
      return `${d.slice(5)} ${wmo(w.daily.code[i]).label} ${Math.round(w.daily.tmin[i])}-${Math.round(w.daily.tmax[i])}°C rain ${w.daily.rain[i].toFixed(1)}mm`;
    });
    lines.push(`Weather now: ${Math.round(w.current.temp)}°C, humidity ${w.current.rh}%, wind ${Math.round(w.current.wind)} km/h`);
    lines.push(`Forecast: ${days.join("; ")}`);
    lines.push(`Root-zone soil water used up: ${Math.round(soilDepletion(w, p.soil) * 100)}%`);
    const sa = sprayAdvice(w);
    const fill = (txt: string, v?: Record<string, string | number>) => txt.replace(/\{(\w+)\}/g, (_, k) => String(v?.[k] ?? ""));
    lines.push(`Spray advice (from forecast): ${fill(sa.title, sa.vars)}. ${fill(sa.detail ?? "", sa.dvars)}`);
  }
  return lines.join("\n");
}
