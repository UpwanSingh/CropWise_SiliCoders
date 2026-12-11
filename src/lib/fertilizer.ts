import type { Crop } from "./crops";
import type { SoilCard } from "./profile";

/**
 * Fertilizer dose from Soil Health Card values using the standard soil-test rating approach:
 * Low -> +25% of recommended dose, Medium -> 100%, High -> -25% (ICAR / state SHC practice).
 * Prices: farmer MRP Dec 2026 — Urea ₹266.50/45 kg, DAP ₹1,350/50 kg (fixed);
 * MOP and SSP are market-priced; averages used, editable in the UI.
 */

export const PRICES = { urea: 266.5, dap: 1350, mop: 1700, ssp: 480 };
export const BAG_KG = { urea: 45, dap: 50, mop: 50, ssp: 50 };

const HA_PER_ACRE = 0.4047;

// SHC rating thresholds (kg/ha available nutrient)
export function rate(n: "n" | "p" | "k", v?: number): "low" | "medium" | "high" | undefined {
  if (v === undefined || Number.isNaN(v)) return undefined;
  const lim = { n: [280, 560], p: [10, 25], k: [110, 280] }[n];
  return v < lim[0] ? "low" : v <= lim[1] ? "medium" : "high";
}
const factor = (r?: string) => (r === "low" ? 1.25 : r === "high" ? 0.75 : 1);

export type Plan = {
  kgPerAcre: { n: number; p: number; k: number };
  bags: { urea: number; dap: number; mop: number };
  kg: { urea: number; dap: number; mop: number };
  cost: number;
  ratings: { n?: string; p?: string; k?: string };
  splits: { day: number; ureaKg: number }[];
  notes: string[];
};

export function fertilizerPlan(crop: Crop, acres: number, card: SoilCard, prices = PRICES, useDap = true): Plan {
  const ratings = { n: rate("n", card.n), p: rate("p", card.p), k: rate("k", card.k) };
  const n = crop.npk[0] * factor(ratings.n) * HA_PER_ACRE;
  const p = crop.npk[1] * factor(ratings.p) * HA_PER_ACRE;
  const k = crop.npk[2] * factor(ratings.k) * HA_PER_ACRE;

  // DAP = 18% N, 46% P2O5 ; SSP = 16% P2O5 ; MOP = 60% K2O ; Urea = 46% N
  const dapKg = useDap ? p / 0.46 : 0;
  const sspKg = useDap ? 0 : p / 0.16;
  const nFromDap = dapKg * 0.18;
  const ureaKg = Math.max(0, (n - nFromDap) / 0.46);
  const mopKg = k / 0.6;

  const notes: string[] = [];
  if (card.ph !== undefined && card.ph < 5.5) notes.push("acidic");
  if (card.ph !== undefined && card.ph > 8.5) notes.push("alkaline");
  if (card.oc !== undefined && card.oc < 0.5) notes.push("lowOC");
  if (!useDap) notes.push("ssp");

  const totalUrea = ureaKg * acres;
  const splits = crop.nSplits.map((s, i) => {
    // DAP N counts toward the basal (first) split
    const nForSplit = (n * acres * s.pct) / 100 - (i === 0 ? nFromDap * acres : 0);
    return { day: s.day, ureaKg: Math.max(0, Math.round(nForSplit / 0.46)) };
  });
  const sum = splits.reduce((a, b) => a + b.ureaKg, 0) || 1;
  splits.forEach((s) => (s.ureaKg = Math.round((s.ureaKg / sum) * totalUrea)));

  const kg = {
    urea: Math.round(totalUrea),
    dap: Math.round((dapKg || sspKg) * acres),
    mop: Math.round(mopKg * acres),
  };
  const bags = {
    urea: +(kg.urea / BAG_KG.urea).toFixed(1),
    dap: +(kg.dap / (useDap ? BAG_KG.dap : BAG_KG.ssp)).toFixed(1),
    mop: +(kg.mop / BAG_KG.mop).toFixed(1),
  };
  const cost =
    bags.urea * prices.urea + bags.dap * (useDap ? prices.dap : prices.ssp) + bags.mop * prices.mop;

  return {
    kgPerAcre: { n: Math.round(n), p: Math.round(p), k: Math.round(k) },
    bags, kg, cost: Math.round(cost), ratings, splits, notes,
  };
}
