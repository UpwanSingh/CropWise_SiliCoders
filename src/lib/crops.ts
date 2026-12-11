import { L } from "./l";

/**
 * Crop knowledge base. General guidance for North/Central India drawn from ICAR / SAU
 * package-of-practice ranges and FAO-56 crop coefficients. Farmers should follow their
 * state's package of practices where it differs. MSPs: kharif 2026-27 (CCEA, 13 May 2026)
 * and rabi RMS 2027-28 (CCEA, 30 Sep 2026).
 */

export type Season = "rabi" | "kharif" | "annual";
export type TaskKind = "irrigate" | "fertilize" | "scout" | "spray" | "harvest" | "field";

export type Task = { day: number; kind: TaskKind; text: string };
export type Stage = { from: number; name: string };

export type Crop = {
  id: string;
  name: string;
  icon: string;
  season: Season;
  sow: [string, string]; // MM-DD window
  days: number;
  stages: Stage[];
  /** FAO-56 Kc: initial, mid, end and stage lengths [ini, dev, mid, late] in days */
  kc: { ini: number; mid: number; end: number; len: [number, number, number, number] };
  water: "low" | "medium" | "high";
  soils: string[];
  ph: [number, number];
  /** recommended N:P2O5:K2O kg per hectare */
  npk: [number, number, number];
  nSplits: { day: number; pct: number }[];
  yieldQ: [number, number]; // quintal per acre
  costAcre: number; // typical paid-out cost ₹/acre
  msp?: number; // ₹/quintal
  price?: number; // typical market ₹/quintal when there is no MSP
  agmark: string; // commodity name on Agmarknet
  frostRisk: boolean;
  /** seed needed per acre (amount + unit) and a short how-to */
  seed: { qty: number; unit: "kg" | "g" | "q"; note: string };
  heatLimit?: { from: number; to: number; maxC: number };
  tasks: Task[];
};

export const CROPS: Crop[] = [
  {
    id: "wheat", name: L("Wheat"), icon: "🌾", season: "rabi", sow: ["11-01", "12-15"], days: 140,
    stages: [
      { from: 0, name: L("Germination") }, { from: 20, name: L("Crown root initiation") },
      { from: 40, name: L("Tillering") }, { from: 60, name: L("Jointing") },
      { from: 80, name: L("Heading & flowering") }, { from: 100, name: L("Grain filling") },
      { from: 125, name: L("Maturity") },
    ],
    kc: { ini: 0.4, mid: 1.15, end: 0.3, len: [20, 30, 50, 40] },
    water: "medium", soils: ["alluvial", "loam", "clay", "black"], ph: [6, 8],
    npk: [120, 60, 40], nSplits: [{ day: 0, pct: 50 }, { day: 21, pct: 25 }, { day: 45, pct: 25 }],
    yieldQ: [18, 22], costAcre: 18000, msp: 2610, agmark: "Wheat", frostRisk: false,
    seed: { qty: 40, unit: "kg", note: L("Late sowing (after 25 Nov): 50 kg. Treat seed with Trichoderma 4 g per kg.") },
    heatLimit: { from: 80, to: 125, maxC: 32 },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose: all P & K and half N at sowing") },
      { day: 21, kind: "irrigate", text: L("First irrigation at crown root initiation (most critical)") },
      { day: 22, kind: "fertilize", text: L("Top-dress quarter N (urea) after first irrigation") },
      { day: 30, kind: "field", text: L("Weed control: spray post-emergence herbicide 30–35 days after sowing") },
      { day: 42, kind: "irrigate", text: L("Second irrigation at tillering") },
      { day: 45, kind: "fertilize", text: L("Top-dress remaining N") },
      { day: 60, kind: "scout", text: L("Check leaves for yellow rust stripes and aphids") },
      { day: 62, kind: "irrigate", text: L("Irrigation at jointing") },
      { day: 82, kind: "irrigate", text: L("Irrigation at flowering — do not skip") },
      { day: 102, kind: "irrigate", text: L("Light irrigation at milk stage; protects grain from heat") },
      { day: 130, kind: "harvest", text: L("Harvest when grains are hard and straw turns golden") },
    ],
  },
  {
    id: "paddy", name: L("Paddy (Rice)"), icon: "🌾", season: "kharif", sow: ["06-15", "07-15"], days: 120,
    stages: [
      { from: 0, name: L("Transplanting & establishment") }, { from: 15, name: L("Tillering") },
      { from: 50, name: L("Panicle initiation") }, { from: 75, name: L("Flowering") },
      { from: 90, name: L("Grain filling") }, { from: 110, name: L("Maturity") },
    ],
    kc: { ini: 1.05, mid: 1.2, end: 0.9, len: [30, 30, 40, 20] },
    water: "high", soils: ["clay", "alluvial", "loam"], ph: [5.5, 7.5],
    npk: [120, 60, 40], nSplits: [{ day: 0, pct: 33 }, { day: 25, pct: 33 }, { day: 50, pct: 34 }],
    yieldQ: [20, 25], costAcre: 22000, msp: 2441, agmark: "Paddy(Dhan)(Common)", frostRisk: false,
    seed: { qty: 8, unit: "kg", note: L("For nursery to plant 1 acre; hybrids 3–4 kg. Soak seed 24 hours before sowing.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose: all P & K and one-third N; zinc sulphate 25 kg/ha if zinc is low") },
      { day: 3, kind: "irrigate", text: L("Keep 2–5 cm standing water for the first weeks") },
      { day: 20, kind: "field", text: L("Weed control by hand or herbicide") },
      { day: 25, kind: "fertilize", text: L("Top-dress one-third N at active tillering") },
      { day: 35, kind: "scout", text: L("Check for stem borer dead hearts and leaf folder") },
      { day: 50, kind: "fertilize", text: L("Top-dress last N at panicle initiation") },
      { day: 60, kind: "scout", text: L("Check for blast (eye-shaped spots) and brown plant hopper at base") },
      { day: 75, kind: "irrigate", text: L("Keep field flooded during flowering") },
      { day: 105, kind: "irrigate", text: L("Drain the field 10–15 days before harvest") },
      { day: 118, kind: "harvest", text: L("Harvest when 80% of grains turn golden") },
    ],
  },
  {
    id: "maize", name: L("Maize"), icon: "🌽", season: "kharif", sow: ["06-15", "07-15"], days: 100,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 20, name: L("Knee-high") },
      { from: 50, name: L("Tasseling & silking") }, { from: 65, name: L("Grain filling") },
      { from: 90, name: L("Maturity") },
    ],
    kc: { ini: 0.3, mid: 1.2, end: 0.6, len: [20, 30, 30, 20] },
    water: "medium", soils: ["alluvial", "loam", "red", "black"], ph: [5.5, 7.5],
    npk: [120, 60, 40], nSplits: [{ day: 0, pct: 33 }, { day: 30, pct: 33 }, { day: 50, pct: 34 }],
    yieldQ: [20, 25], costAcre: 18000, msp: 2410, agmark: "Maize", frostRisk: false,
    seed: { qty: 8, unit: "kg", note: L("Hybrid seed; rows 60 cm apart, plants 20 cm apart.") },
    heatLimit: { from: 50, to: 65, maxC: 35 },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose: all P & K and one-third N") },
      { day: 15, kind: "scout", text: L("Check leaf whorls for fall armyworm (sawdust-like droppings)") },
      { day: 25, kind: "field", text: L("Weeding and earthing up") },
      { day: 30, kind: "fertilize", text: L("Top-dress one-third N at knee-high stage") },
      { day: 50, kind: "fertilize", text: L("Top-dress last N at tasseling") },
      { day: 52, kind: "irrigate", text: L("Irrigate at tasseling-silking if no rain — most critical stage") },
      { day: 70, kind: "irrigate", text: L("Irrigate at grain filling if soil is dry") },
      { day: 98, kind: "harvest", text: L("Harvest when husks turn dry and grains are hard") },
    ],
  },
  {
    id: "mustard", name: L("Mustard"), icon: "🌼", season: "rabi", sow: ["10-01", "10-31"], days: 130,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 25, name: L("Branching") },
      { from: 45, name: L("Flowering") }, { from: 70, name: L("Pod formation") },
      { from: 110, name: L("Maturity") },
    ],
    kc: { ini: 0.35, mid: 1.15, end: 0.35, len: [25, 35, 45, 25] },
    water: "low", soils: ["alluvial", "loam", "sandy"], ph: [6, 8],
    npk: [80, 40, 40], nSplits: [{ day: 0, pct: 50 }, { day: 30, pct: 50 }],
    yieldQ: [7, 9], costAcre: 14000, msp: 6613, agmark: "Mustard", frostRisk: true,
    seed: { qty: 1.5, unit: "kg", note: L("Rows 45 cm apart; thin plants to 15 cm after 2 weeks.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose: all P & K, half N and 40 kg/ha sulphur") },
      { day: 15, kind: "field", text: L("Thin plants to 10–15 cm apart") },
      { day: 30, kind: "irrigate", text: L("First irrigation at branching") },
      { day: 31, kind: "fertilize", text: L("Top-dress remaining N after first irrigation") },
      { day: 45, kind: "scout", text: L("Check flower buds for aphids (mustard aphid peaks in cold, cloudy weather)") },
      { day: 65, kind: "irrigate", text: L("Second irrigation at pod formation") },
      { day: 125, kind: "harvest", text: L("Harvest when 75% pods turn yellow to avoid shattering") },
    ],
  },
  {
    id: "gram", name: L("Gram (Chana)"), icon: "🫘", season: "rabi", sow: ["10-15", "11-15"], days: 120,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 30, name: L("Branching") },
      { from: 50, name: L("Flowering") }, { from: 70, name: L("Pod filling") },
      { from: 105, name: L("Maturity") },
    ],
    kc: { ini: 0.4, mid: 1.0, end: 0.35, len: [20, 30, 45, 25] },
    water: "low", soils: ["loam", "black", "alluvial", "clay"], ph: [6, 8],
    npk: [20, 40, 20], nSplits: [{ day: 0, pct: 100 }],
    yieldQ: [6, 8], costAcre: 12000, msp: 5958, agmark: "Bengal Gram(Gram)(Whole)", frostRisk: true,
    seed: { qty: 32, unit: "kg", note: L("Large-seeded (kabuli) 40 kg. Treat with Rhizobium + Trichoderma.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Treat seed with Rhizobium + Trichoderma; apply full fertilizer at sowing") },
      { day: 30, kind: "field", text: L("Nip the top buds to promote branching (nipping)") },
      { day: 45, kind: "irrigate", text: L("Light irrigation before flowering if soil is dry") },
      { day: 55, kind: "scout", text: L("Install pheromone traps; check for pod borer eggs and larvae") },
      { day: 75, kind: "irrigate", text: L("Light irrigation at pod filling") },
      { day: 115, kind: "harvest", text: L("Harvest when leaves turn reddish-brown and pods dry") },
    ],
  },
  {
    id: "potato", name: L("Potato"), icon: "🥔", season: "rabi", sow: ["10-10", "11-10"], days: 100,
    stages: [
      { from: 0, name: L("Sprouting & emergence") }, { from: 25, name: L("Vegetative growth") },
      { from: 40, name: L("Tuber initiation") }, { from: 55, name: L("Tuber bulking") },
      { from: 90, name: L("Maturity") },
    ],
    kc: { ini: 0.5, mid: 1.15, end: 0.75, len: [25, 30, 30, 15] },
    water: "medium", soils: ["alluvial", "loam", "sandy"], ph: [5.2, 6.5],
    npk: [180, 80, 100], nSplits: [{ day: 0, pct: 50 }, { day: 30, pct: 50 }],
    yieldQ: [100, 120], costAcre: 60000, price: 1100, agmark: "Potato", frostRisk: true,
    seed: { qty: 10, unit: "q", note: L("Seed tubers of 30–50 g; cut large tubers with 2–3 eyes each.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose: all P & K and half N in furrows") },
      { day: 10, kind: "irrigate", text: L("First light irrigation 8–10 days after planting") },
      { day: 30, kind: "fertilize", text: L("Top-dress remaining N and earth up the ridges") },
      { day: 40, kind: "scout", text: L("Watch for late blight on cool, foggy days — water-soaked leaf patches") },
      { day: 45, kind: "irrigate", text: L("Keep soil moist during tuber initiation; irrigate every 8–12 days") },
      { day: 85, kind: "irrigate", text: L("Stop irrigation 10 days before dehaulming") },
      { day: 90, kind: "field", text: L("Cut haulms (dehaulming) to harden the skin") },
      { day: 100, kind: "harvest", text: L("Dig tubers 10–15 days after dehaulming") },
    ],
  },
  {
    id: "tomato", name: L("Tomato"), icon: "🍅", season: "rabi", sow: ["10-01", "11-30"], days: 120,
    stages: [
      { from: 0, name: L("Transplant establishment") }, { from: 25, name: L("Vegetative growth") },
      { from: 40, name: L("Flowering & fruit set") }, { from: 70, name: L("Harvesting") },
    ],
    kc: { ini: 0.6, mid: 1.15, end: 0.8, len: [30, 40, 40, 10] },
    water: "medium", soils: ["loam", "red", "alluvial", "sandy"], ph: [6, 7],
    npk: [120, 80, 80], nSplits: [{ day: 0, pct: 40 }, { day: 30, pct: 30 }, { day: 60, pct: 30 }],
    yieldQ: [100, 160], costAcre: 70000, price: 1500, agmark: "Tomato", frostRisk: true,
    seed: { qty: 60, unit: "g", note: L("For nursery to plant 1 acre; hybrids 40–50 g.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose with well-rotted manure; transplant 25–30 day old seedlings") },
      { day: 15, kind: "field", text: L("Stake plants and remove weeds") },
      { day: 20, kind: "scout", text: L("Check for whitefly and leaf curl; remove infected plants early") },
      { day: 30, kind: "fertilize", text: L("Top-dress N and K") },
      { day: 45, kind: "scout", text: L("Install fruit borer pheromone traps (5 per acre)") },
      { day: 60, kind: "fertilize", text: L("Second top-dress; spray calcium if fruits show blossom-end rot") },
      { day: 70, kind: "harvest", text: L("Start picking at breaker stage every 3–4 days") },
    ],
  },
  {
    id: "onion", name: L("Onion"), icon: "🧅", season: "rabi", sow: ["12-15", "01-15"], days: 120,
    stages: [
      { from: 0, name: L("Transplant establishment") }, { from: 20, name: L("Vegetative growth") },
      { from: 60, name: L("Bulb development") }, { from: 100, name: L("Maturity") },
    ],
    kc: { ini: 0.7, mid: 1.05, end: 0.75, len: [20, 30, 50, 20] },
    water: "medium", soils: ["loam", "alluvial", "black", "red"], ph: [6, 7.5],
    npk: [100, 50, 80], nSplits: [{ day: 0, pct: 50 }, { day: 30, pct: 25 }, { day: 45, pct: 25 }],
    yieldQ: [80, 120], costAcre: 50000, price: 1800, agmark: "Onion", frostRisk: false,
    seed: { qty: 3, unit: "kg", note: L("For nursery to plant 1 acre; transplant 6–8 week seedlings.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose with sulphur 30 kg/ha; transplant 6–8 week seedlings") },
      { day: 3, kind: "irrigate", text: L("Light irrigation right after transplanting") },
      { day: 30, kind: "fertilize", text: L("Top-dress N") },
      { day: 40, kind: "scout", text: L("Check for thrips (silvery streaks) and purple blotch") },
      { day: 45, kind: "fertilize", text: L("Last N dose — no N after 60 days") },
      { day: 100, kind: "irrigate", text: L("Stop irrigation 10–15 days before harvest") },
      { day: 115, kind: "harvest", text: L("Harvest when 50% tops fall over; cure bulbs in shade") },
    ],
  },
  {
    id: "cotton", name: L("Cotton"), icon: "☁️", season: "kharif", sow: ["05-01", "06-15"], days: 180,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 35, name: L("Square formation") },
      { from: 60, name: L("Flowering") }, { from: 90, name: L("Boll development") },
      { from: 140, name: L("Boll opening & picking") },
    ],
    kc: { ini: 0.35, mid: 1.2, end: 0.6, len: [30, 50, 55, 45] },
    water: "medium", soils: ["black", "alluvial", "loam"], ph: [6, 8],
    npk: [150, 60, 60], nSplits: [{ day: 0, pct: 20 }, { day: 30, pct: 30 }, { day: 60, pct: 30 }, { day: 90, pct: 20 }],
    yieldQ: [8, 12], costAcre: 30000, msp: 8267, agmark: "Cotton", frostRisk: false,
    seed: { qty: 0.95, unit: "kg", note: L("Two 475 g packets of Bt seed with the refuge seed in the packet.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose: all P & K and 20% N") },
      { day: 30, kind: "fertilize", text: L("Top-dress N; hoe and weed") },
      { day: 40, kind: "scout", text: L("Check for whitefly, jassids and thrips under leaves") },
      { day: 60, kind: "scout", text: L("Install pink bollworm pheromone traps; check rosette flowers") },
      { day: 60, kind: "fertilize", text: L("Top-dress N at flowering") },
      { day: 70, kind: "irrigate", text: L("Irrigate at flowering and boll formation if no rain") },
      { day: 90, kind: "fertilize", text: L("Last N dose") },
      { day: 145, kind: "harvest", text: L("Pick open bolls in dry weather; keep trash out") },
    ],
  },
  {
    id: "sugarcane", name: L("Sugarcane"), icon: "🎋", season: "annual", sow: ["02-01", "03-31"], days: 330,
    stages: [
      { from: 0, name: L("Germination") }, { from: 35, name: L("Tillering") },
      { from: 120, name: L("Grand growth") }, { from: 270, name: L("Maturity") },
    ],
    kc: { ini: 0.4, mid: 1.25, end: 0.75, len: [35, 60, 180, 55] },
    water: "high", soils: ["alluvial", "loam", "black", "clay"], ph: [6.5, 8],
    npk: [150, 60, 60], nSplits: [{ day: 0, pct: 33 }, { day: 45, pct: 33 }, { day: 90, pct: 34 }],
    yieldQ: [300, 350], costAcre: 70000, price: 370, agmark: "Sugarcane", frostRisk: false,
    seed: { qty: 30, unit: "q", note: L("Three-bud setts (about 16,000 per acre) from a healthy crop.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Treat setts with fungicide; basal P & K and one-third N") },
      { day: 30, kind: "field", text: L("Gap filling and first hoeing") },
      { day: 45, kind: "fertilize", text: L("Top-dress one-third N") },
      { day: 60, kind: "scout", text: L("Check for early shoot borer (dead hearts)") },
      { day: 90, kind: "fertilize", text: L("Last N dose and earthing up") },
      { day: 120, kind: "irrigate", text: L("Irrigate every 7–10 days in summer during grand growth") },
      { day: 150, kind: "field", text: L("Tie canes (propping) before monsoon winds") },
      { day: 320, kind: "harvest", text: L("Harvest at maturity; supply to mill quickly") },
    ],
  },
  {
    id: "soybean", name: L("Soybean"), icon: "🫛", season: "kharif", sow: ["06-15", "07-05"], days: 100,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 35, name: L("Flowering") },
      { from: 50, name: L("Pod formation") }, { from: 65, name: L("Seed filling") },
      { from: 90, name: L("Maturity") },
    ],
    kc: { ini: 0.4, mid: 1.15, end: 0.5, len: [15, 25, 40, 20] },
    water: "medium", soils: ["black", "loam", "clay"], ph: [6, 7.5],
    npk: [20, 60, 40], nSplits: [{ day: 0, pct: 100 }],
    yieldQ: [8, 10], costAcre: 15000, msp: 5708, agmark: "Soyabean", frostRisk: false,
    seed: { qty: 30, unit: "kg", note: L("Rows 45 cm apart. Treat with Rhizobium + PSB culture.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Seed treatment with Rhizobium + PSB; full fertilizer and 20 kg/ha sulphur at sowing") },
      { day: 20, kind: "field", text: L("Weed control 20–25 days after sowing") },
      { day: 30, kind: "scout", text: L("Check for girdle beetle and semilooper caterpillars") },
      { day: 55, kind: "irrigate", text: L("Protective irrigation at pod filling if dry spell > 10 days") },
      { day: 98, kind: "harvest", text: L("Harvest when 95% pods turn brown") },
    ],
  },
  {
    id: "bajra", name: L("Bajra (Pearl millet)"), icon: "🌾", season: "kharif", sow: ["07-01", "07-25"], days: 85,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 20, name: L("Tillering") },
      { from: 45, name: L("Flowering") }, { from: 60, name: L("Grain filling") },
      { from: 78, name: L("Maturity") },
    ],
    kc: { ini: 0.3, mid: 1.0, end: 0.3, len: [15, 25, 30, 15] },
    water: "low", soils: ["sandy", "loam", "alluvial"], ph: [6.5, 8.5],
    npk: [80, 40, 20], nSplits: [{ day: 0, pct: 50 }, { day: 25, pct: 50 }],
    yieldQ: [8, 12], costAcre: 10000, msp: 2900, agmark: "Bajra(Pearl Millet/Cumbu)", frostRisk: false,
    seed: { qty: 1.6, unit: "kg", note: L("Hybrid seed; rows 45 cm apart.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Basal dose: all P & K and half N") },
      { day: 20, kind: "field", text: L("Thinning and weeding") },
      { day: 25, kind: "fertilize", text: L("Top-dress remaining N when soil is moist") },
      { day: 45, kind: "irrigate", text: L("Protective irrigation at flowering if dry") },
      { day: 83, kind: "harvest", text: L("Harvest ear heads when grains are hard") },
    ],
  },
  {
    id: "tur", name: L("Tur (Arhar)"), icon: "🫘", season: "kharif", sow: ["06-15", "07-15"], days: 180,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 30, name: L("Vegetative growth") },
      { from: 100, name: L("Flowering") }, { from: 125, name: L("Pod filling") },
      { from: 165, name: L("Maturity") },
    ],
    kc: { ini: 0.4, mid: 1.15, end: 0.35, len: [20, 40, 80, 40] },
    water: "low", soils: ["black", "loam", "red", "alluvial"], ph: [6.5, 7.5],
    npk: [25, 50, 20], nSplits: [{ day: 0, pct: 100 }],
    yieldQ: [6, 8], costAcre: 15000, msp: 8450, agmark: "Arhar (Tur/Red Gram)(Whole)", frostRisk: true,
    seed: { qty: 6, unit: "kg", note: L("Rows 60–90 cm apart. Treat with Rhizobium.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Rhizobium seed treatment; full fertilizer at sowing") },
      { day: 25, kind: "field", text: L("Two weedings by 45 days") },
      { day: 100, kind: "scout", text: L("Install pheromone traps; check for pod borer and pod fly") },
      { day: 110, kind: "irrigate", text: L("Protective irrigation at flowering and pod filling") },
      { day: 175, kind: "harvest", text: L("Harvest when 80% pods turn brown") },
    ],
  },
  {
    id: "groundnut", name: L("Groundnut"), icon: "🥜", season: "kharif", sow: ["06-15", "07-10"], days: 115,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 25, name: L("Flowering") },
      { from: 45, name: L("Pegging") }, { from: 65, name: L("Pod development") },
      { from: 100, name: L("Maturity") },
    ],
    kc: { ini: 0.4, mid: 1.15, end: 0.6, len: [25, 35, 35, 20] },
    water: "low", soils: ["sandy", "red", "loam", "alluvial"], ph: [6, 7.5],
    npk: [25, 50, 40], nSplits: [{ day: 0, pct: 100 }],
    yieldQ: [8, 10], costAcre: 25000, msp: 7517, agmark: "Groundnut", frostRisk: false,
    seed: { qty: 40, unit: "kg", note: L("Kernels; bold-seeded varieties 50 kg. Treat with Trichoderma.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Full fertilizer at sowing; treat seed with Trichoderma") },
      { day: 40, kind: "fertilize", text: L("Apply gypsum 200 kg/acre at pegging and earth up") },
      { day: 45, kind: "irrigate", text: L("Keep soil moist at pegging and pod development") },
      { day: 50, kind: "scout", text: L("Check for leaf spots (tikka) and leaf miner") },
      { day: 112, kind: "harvest", text: L("Harvest when inner pod shell turns dark") },
    ],
  },
  {
    id: "moong", name: L("Moong (Green gram)"), icon: "🫛", season: "kharif", sow: ["07-01", "07-20"], days: 70,
    stages: [
      { from: 0, name: L("Emergence") }, { from: 30, name: L("Flowering") },
      { from: 45, name: L("Pod filling") }, { from: 62, name: L("Maturity") },
    ],
    kc: { ini: 0.4, mid: 1.05, end: 0.35, len: [15, 20, 25, 10] },
    water: "low", soils: ["loam", "sandy", "alluvial", "red"], ph: [6.2, 7.5],
    npk: [20, 40, 20], nSplits: [{ day: 0, pct: 100 }],
    yieldQ: [4, 5], costAcre: 10000, msp: 8780, agmark: "Green Gram (Moong)(Whole)", frostRisk: false,
    seed: { qty: 8, unit: "kg", note: L("Rows 30 cm apart. Treat with Rhizobium.") },
    tasks: [
      { day: 0, kind: "fertilize", text: L("Rhizobium seed treatment; full fertilizer at sowing") },
      { day: 20, kind: "field", text: L("Weed once at 20–25 days") },
      { day: 25, kind: "scout", text: L("Check for yellow mosaic (yellow patches) and whitefly; remove sick plants") },
      { day: 65, kind: "harvest", text: L("Pick pods in 2–3 rounds as they turn black") },
    ],
  },
];

export const cropById = (id: string) => CROPS.find((c) => c.id === id);

export function stageOf(crop: Crop, day: number): Stage {
  let s = crop.stages[0];
  for (const st of crop.stages) if (day >= st.from) s = st;
  return s;
}

/** FAO-56 single crop coefficient for a given day after sowing */
export function kcOn(crop: Crop, day: number) {
  const { ini, mid, end, len } = crop.kc;
  const [a, b, c, d] = len;
  if (day <= a) return ini;
  if (day <= a + b) return ini + ((day - a) / b) * (mid - ini);
  if (day <= a + b + c) return mid;
  if (day <= a + b + c + d) return mid + ((day - a - b - c) / d) * (end - mid);
  return end;
}

export const cropPrice = (c: Crop) => c.msp ?? c.price ?? 0;

/** Is today (or a given date) inside the crop's usual sowing window? */
export function inSowingWindow(c: Crop, d = new Date(), slackDays = 0) {
  const y = d.getFullYear();
  const mk = (md: string, yy: number) => new Date(`${yy}-${md}T00:00:00`);
  let start = mk(c.sow[0], y);
  let endD = mk(c.sow[1], y);
  if (endD < start) endD = mk(c.sow[1], y + 1); // window crosses new year
  const check = (s: Date, e: Date) =>
    d.getTime() >= s.getTime() - slackDays * 864e5 && d.getTime() <= e.getTime() + slackDays * 864e5;
  if (check(start, endD)) return true;
  start = mk(c.sow[0], y - 1);
  endD = mk(c.sow[1], y - 1);
  if (endD < start) endD = mk(c.sow[1], y);
  return check(start, endD);
}

/** Days until the next sowing window opens (0 if open now) */
export function daysToSowing(c: Crop, d = new Date()) {
  if (inSowingWindow(c, d)) return 0;
  for (let i = 1; i <= 366; i++) {
    if (inSowingWindow(c, new Date(d.getTime() + i * 864e5))) return i;
  }
  return 366;
}
