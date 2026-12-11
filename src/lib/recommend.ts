import { CROPS, cropById, cropPrice, daysToSowing, type Crop } from "./crops";
import { L } from "./l";
import type { Profile } from "./profile";

const LEGUMES = ["gram", "tur", "moong", "soybean", "groundnut"];
const CEREALS = ["wheat", "paddy", "maize", "bajra"];

export type Rec = {
  crop: Crop;
  score: number;
  profitAcre: number;
  startsIn: number;
  reasons: { good: boolean; text: string; vars?: Record<string, string | number> }[];
};

export function recommend(p: Profile, horizonDays = 75): Rec[] {
  const last = p.crops.map((f) => cropById(f.cropId)).filter(Boolean) as Crop[];
  const ph = p.soilCard.ph;
  const out: Rec[] = [];

  for (const c of CROPS) {
    const startsIn = daysToSowing(c);
    if (startsIn > horizonDays) continue;
    const reasons: Rec["reasons"] = [];
    let score = 0;

    const profitAcre = ((c.yieldQ[0] + c.yieldQ[1]) / 2) * cropPrice(c) - c.costAcre;
    score += Math.max(-20, Math.min(40, profitAcre / 1500));

    if (startsIn === 0) { score += 10; reasons.push({ good: true, text: L("Sowing time is now") }); }
    else reasons.push({ good: true, text: L("Sowing starts in {n} days"), vars: { n: startsIn } });

    if (c.soils.includes(p.soil)) { score += 12; reasons.push({ good: true, text: L("Suits your soil") }); }
    else { score -= 12; reasons.push({ good: false, text: L("Not ideal for your soil") }); }

    if (ph !== undefined) {
      if (ph >= c.ph[0] && ph <= c.ph[1]) { score += 6; reasons.push({ good: true, text: L("Your soil pH {ph} is right"), vars: { ph } }); }
      else { score -= 10; reasons.push({ good: false, text: L("Needs pH {a}–{b}; yours is {ph}"), vars: { a: c.ph[0], b: c.ph[1], ph } }); }
    }

    if (p.irrigation === "rainfed") {
      if (c.water === "high") { score -= 40; reasons.push({ good: false, text: L("Needs a lot of water — risky without irrigation") }); }
      else if (c.water === "low") { score += 12; reasons.push({ good: true, text: L("Needs little water — safe for rainfed land") }); }
    } else if (c.water === "low") { score += 4; reasons.push({ good: true, text: L("Saves water and diesel") }); }

    if (last.some((x) => CEREALS.includes(x.id)) && LEGUMES.includes(c.id)) {
      score += 10; reasons.push({ good: true, text: L("Pulse after cereal adds nitrogen to soil") });
    }
    if (last.some((x) => x.id === c.id)) { score -= 6; reasons.push({ good: false, text: L("Same crop again raises pest and disease risk") }); }

    if (c.msp) { score += 4; reasons.push({ good: true, text: L("MSP support: {p}/q"), vars: { p: c.msp } }); }
    else { reasons.push({ good: false, text: L("No MSP — price can swing a lot") }); }

    out.push({ crop: c, score, profitAcre, startsIn, reasons });
  }
  return out.sort((a, b) => b.score - a.score);
}
