import { L } from "./l";
import { nowIndex, type Weather } from "./weather";

/**
 * Pest & disease knowledge base, written in IPM order (prevent -> organic -> chemical).
 * Chemical doses are common label doses per litre of water for knapsack spraying
 * (~150–200 L per acre). Always read the product label. No banned or restricted
 * molecules (see pesticides.ts) are recommended here.
 */

export type Symptom =
  | "spots" | "yellowing" | "powder" | "holes" | "wilting" | "curling" | "insects" | "rot" | "stripes"
  | "deadheart" | "mosaic" | "stunted" | "webbing" | "fruitdamage";

export const SYMPTOMS: { id: Symptom; icon: string; label: string }[] = [
  { id: "spots", icon: "🟤", label: L("Spots or patches on leaves") },
  { id: "stripes", icon: "〰️", label: L("Stripes or streaks on leaves") },
  { id: "powder", icon: "🟡", label: L("Powder or rust on leaves") },
  { id: "yellowing", icon: "💛", label: L("Leaves turning yellow") },
  { id: "mosaic", icon: "🧩", label: L("Yellow-green mosaic pattern") },
  { id: "curling", icon: "🌀", label: L("Leaves curling or crinkled") },
  { id: "wilting", icon: "🥀", label: L("Plant wilting or drying") },
  { id: "holes", icon: "🕳️", label: L("Holes or chewed leaves") },
  { id: "insects", icon: "🐛", label: L("Insects visible on plant") },
  { id: "deadheart", icon: "💀", label: L("Central shoot dried (dead heart)") },
  { id: "fruitdamage", icon: "🍅", label: L("Damaged pods, fruits or bolls") },
  { id: "rot", icon: "🫠", label: L("Rotting stem, root or fruit") },
  { id: "webbing", icon: "🕸️", label: L("Leaves folded or webbed") },
  { id: "stunted", icon: "📉", label: L("Plant stunted, poor growth") },
];

export type Risk = {
  /** hours (in the 48h before + 48h after now) meeting the condition for medium / high risk */
  tMin: number; tMax: number; rhMin: number; med: number; high: number; months?: number[];
};

export type Problem = {
  id: string;
  crops: string[];
  name: string;
  kind: "fungus" | "bacteria" | "virus" | "insect" | "nutrient";
  symptoms: Symptom[];
  look: string;
  prevent: string[];
  organic: string[];
  chemical: { product: string; dose: string; note?: string }[];
  risk?: Risk;
};

export const PROBLEMS: Problem[] = [
  // ---------------- Wheat ----------------
  {
    id: "wheat-rust", crops: ["wheat"], name: L("Yellow / brown rust"), kind: "fungus",
    symptoms: ["powder", "stripes", "yellowing"],
    look: L("Yellow powder in stripes (yellow rust) or orange-brown pustules scattered on leaves (brown rust). Powder rubs off on fingers."),
    prevent: [L("Sow rust-resistant varieties recommended for your state"), L("Avoid late sowing and excess nitrogen")],
    organic: [L("Remove volunteer wheat plants; monitor fields weekly in January–February")],
    chemical: [{ product: "Propiconazole 25 EC", dose: L("1 ml per litre water"), note: L("Repeat after 15 days if needed") },
      { product: "Tebuconazole 25.9 EC", dose: L("1 ml per litre water") }],
    risk: { tMin: 7, tMax: 18, rhMin: 92, med: 14, high: 30, months: [12, 1, 2, 3] },
  },
  {
    id: "wheat-aphid", crops: ["wheat", "barley"], name: L("Wheat aphid"), kind: "insect",
    symptoms: ["insects", "yellowing", "curling"],
    look: L("Small green-black insects in colonies on leaves and ears; sticky honeydew."),
    prevent: [L("Timely sowing; avoid excess nitrogen")],
    organic: [L("Spray neem oil 1500 ppm @ 5 ml per litre"), L("Conserve ladybird beetles — they eat aphids")],
    chemical: [{ product: "Thiamethoxam 25 WG", dose: L("0.2 g per litre water"), note: L("Spray only if more than 10 aphids per ear") }],
    risk: { tMin: 10, tMax: 25, rhMin: 70, med: 40, high: 72, months: [1, 2, 3] },
  },
  {
    id: "wheat-termite", crops: ["wheat", "sugarcane", "groundnut"], name: L("Termites"), kind: "insect",
    symptoms: ["wilting", "stunted", "deadheart"],
    look: L("Plants dry in patches and pull out easily; roots eaten, soil tunnels near roots."),
    prevent: [L("Use only well-rotted manure"), L("Irrigate on time — termites attack in dry soil")],
    organic: [L("Mix neem cake 80 kg per acre in soil before sowing")],
    chemical: [{ product: "Fipronil 0.3 GR", dose: L("8 kg per acre mixed in soil"), note: L("Or seed treatment as per label") }],
  },
  // ---------------- Paddy ----------------
  {
    id: "paddy-blast", crops: ["paddy"], name: L("Rice blast"), kind: "fungus",
    symptoms: ["spots", "rot"],
    look: L("Eye- or spindle-shaped spots with grey centre and brown edge on leaves; neck turns black and breaks."),
    prevent: [L("Use resistant varieties; avoid excess nitrogen"), L("Treat seed with Trichoderma 10 g per kg")],
    organic: [L("Spray Pseudomonas fluorescens 10 g per litre")],
    chemical: [{ product: "Tricyclazole 75 WP", dose: L("0.6 g per litre water") },
      { product: "Azoxystrobin 23 SC", dose: L("1 ml per litre water") }],
    risk: { tMin: 20, tMax: 28, rhMin: 90, med: 16, high: 30, months: [7, 8, 9, 10] },
  },
  {
    id: "paddy-blb", crops: ["paddy"], name: L("Bacterial leaf blight"), kind: "bacteria",
    symptoms: ["yellowing", "stripes", "wilting"],
    look: L("Leaf tips turn yellow then straw-coloured with wavy edges, moving down the leaf; milky drops in the morning."),
    prevent: [L("Balanced nitrogen; do not flood from infected fields"), L("Resistant varieties")],
    organic: [L("Drain field for 3–4 days; spray fresh cow-dung extract 20%")],
    chemical: [{ product: "Copper oxychloride 50 WP", dose: L("2.5 g per litre water") }],
    risk: { tMin: 25, tMax: 34, rhMin: 85, med: 24, high: 40, months: [7, 8, 9] },
  },
  {
    id: "paddy-sheath", crops: ["paddy"], name: L("Sheath blight"), kind: "fungus",
    symptoms: ["spots", "rot"],
    look: L("Oval greenish-grey patches with brown border on leaf sheath near water level."),
    prevent: [L("Wider spacing; avoid excess nitrogen")],
    organic: [L("Spray Trichoderma or Pseudomonas 10 g per litre")],
    chemical: [{ product: "Hexaconazole 5 EC", dose: L("2 ml per litre water") },
      { product: "Validamycin 3 L", dose: L("2 ml per litre water") }],
    risk: { tMin: 26, tMax: 33, rhMin: 90, med: 20, high: 36, months: [8, 9, 10] },
  },
  {
    id: "paddy-stemborer", crops: ["paddy"], name: L("Stem borer"), kind: "insect",
    symptoms: ["deadheart", "insects"],
    look: L("Central shoot dries (dead heart) in young crop; white empty ears at flowering (white ear)."),
    prevent: [L("Clip seedling tips before transplanting to remove eggs"), L("Light traps; destroy stubble after harvest")],
    organic: [L("Release Trichogramma egg parasitoid cards 2 per acre")],
    chemical: [{ product: "Chlorantraniliprole 0.4 GR", dose: L("4 kg per acre in standing water") },
      { product: "Cartap hydrochloride 4 G", dose: L("7.5 kg per acre") }],
  },
  {
    id: "paddy-bph", crops: ["paddy"], name: L("Brown plant hopper"), kind: "insect",
    symptoms: ["insects", "wilting", "yellowing"],
    look: L("Brown insects at the base of plants; circular patches dry up suddenly (hopper burn)."),
    prevent: [L("Leave a 30 cm alley every 2 m for air; avoid excess nitrogen")],
    organic: [L("Drain water for a few days; do not spray synthetic pyrethroids — they cause resurgence")],
    chemical: [{ product: "Pymetrozine 50 WG", dose: L("0.6 g per litre, spray at plant base") },
      { product: "Buprofezin 25 SC", dose: L("1.6 ml per litre, spray at plant base") }],
    risk: { tMin: 25, tMax: 32, rhMin: 85, med: 30, high: 50, months: [8, 9, 10] },
  },
  {
    id: "paddy-leaffolder", crops: ["paddy"], name: L("Leaf folder"), kind: "insect",
    symptoms: ["webbing", "holes"],
    look: L("Leaves folded lengthwise with white streaks where green tissue is scraped."),
    prevent: [L("Balanced nitrogen; remove grassy weeds on bunds")],
    organic: [L("Pass a rope over the crop to dislodge larvae; Trichogramma cards")],
    chemical: [{ product: "Chlorantraniliprole 18.5 SC", dose: L("0.3 ml per litre water") }],
  },
  {
    id: "paddy-zinc", crops: ["paddy", "maize", "wheat"], name: L("Zinc deficiency (Khaira)"), kind: "nutrient",
    symptoms: ["spots", "stunted", "yellowing"],
    look: L("Rusty brown spots on older leaves 2–4 weeks after transplanting; uneven, stunted growth."),
    prevent: [L("Apply zinc sulphate 10 kg per acre at puddling")],
    organic: [L("Add well-rotted farmyard manure")],
    chemical: [{ product: "Zinc sulphate 21% + lime", dose: L("5 g zinc sulphate + 2.5 g lime per litre") }],
  },
  // ---------------- Maize ----------------
  {
    id: "maize-faw", crops: ["maize", "bajra"], name: L("Fall armyworm"), kind: "insect",
    symptoms: ["holes", "insects", "deadheart"],
    look: L("Ragged holes in leaves, sawdust-like droppings in the whorl; larva has an inverted Y on its head."),
    prevent: [L("Sow on time; intercrop with pulses"), L("Install 5 pheromone traps per acre")],
    organic: [L("Put sand + lime (9:1) in the whorl"), L("Spray neem oil 1500 ppm @ 5 ml per litre at early stage")],
    chemical: [{ product: "Spinetoram 11.7 SC", dose: L("0.5 ml per litre, into the whorl") },
      { product: "Emamectin benzoate 5 SG", dose: L("0.4 g per litre water") }],
    risk: { tMin: 22, tMax: 34, rhMin: 60, med: 40, high: 70, months: [6, 7, 8, 9, 10] },
  },
  {
    id: "maize-tlb", crops: ["maize"], name: L("Turcicum leaf blight"), kind: "fungus",
    symptoms: ["spots", "wilting"],
    look: L("Long cigar-shaped grey-green to tan lesions on leaves, starting from lower leaves."),
    prevent: [L("Resistant hybrids; crop rotation")],
    organic: [L("Remove and burn lower infected leaves")],
    chemical: [{ product: "Mancozeb 75 WP", dose: L("2.5 g per litre water") },
      { product: "Azoxystrobin 23 SC", dose: L("1 ml per litre water") }],
    risk: { tMin: 18, tMax: 27, rhMin: 90, med: 16, high: 30 },
  },
  // ---------------- Mustard ----------------
  {
    id: "mustard-aphid", crops: ["mustard"], name: L("Mustard aphid"), kind: "insect",
    symptoms: ["insects", "curling", "stunted"],
    look: L("Dense colonies of grey-green aphids on flower heads and pods; pods do not form."),
    prevent: [L("Sow early (by mid-October) to escape aphid peak")],
    organic: [L("Spray neem oil 1500 ppm @ 5 ml per litre"), L("Break off and destroy heavily infested twigs")],
    chemical: [{ product: "Thiamethoxam 25 WG", dose: L("0.2 g per litre water"), note: L("Spray in the evening to protect bees") },
      { product: "Flonicamid 50 WG", dose: L("0.3 g per litre water") }],
    risk: { tMin: 10, tMax: 20, rhMin: 75, med: 40, high: 72, months: [12, 1, 2] },
  },
  {
    id: "mustard-alternaria", crops: ["mustard"], name: L("Alternaria blight"), kind: "fungus",
    symptoms: ["spots"],
    look: L("Dark brown round spots with rings on leaves and pods."),
    prevent: [L("Healthy seed; timely sowing; remove infected leaves")],
    organic: [L("Spray Trichoderma 10 g per litre")],
    chemical: [{ product: "Mancozeb 75 WP", dose: L("2.5 g per litre water") }],
    risk: { tMin: 12, tMax: 25, rhMin: 92, med: 18, high: 36, months: [12, 1, 2] },
  },
  {
    id: "mustard-whiterust", crops: ["mustard"], name: L("White rust"), kind: "fungus",
    symptoms: ["spots", "powder", "curling"],
    look: L("White raised blisters under leaves; twisted, swollen flower stalks (stag head)."),
    prevent: [L("Seed treatment with metalaxyl; avoid late sowing")],
    organic: [L("Remove stag-head plants")],
    chemical: [{ product: "Metalaxyl 8% + Mancozeb 64% WP", dose: L("2.5 g per litre water") }],
    risk: { tMin: 10, tMax: 20, rhMin: 94, med: 18, high: 36, months: [12, 1, 2] },
  },
  // ---------------- Pulses ----------------
  {
    id: "pulse-podborer", crops: ["gram", "tur", "tomato", "cotton"], name: L("Pod / fruit borer (Helicoverpa)"), kind: "insect",
    symptoms: ["fruitdamage", "holes", "insects"],
    look: L("Green-brown caterpillar with its head inside pods or fruits; round holes in pods."),
    prevent: [L("Pheromone traps 5 per acre; bird perches 20 per acre"), L("Intercrop with coriander or marigold as trap")],
    organic: [L("Spray HaNPV 250 LE per acre in the evening"), L("Neem seed kernel extract 5%")],
    chemical: [{ product: "Emamectin benzoate 5 SG", dose: L("0.4 g per litre water") },
      { product: "Chlorantraniliprole 18.5 SC", dose: L("0.3 ml per litre water") },
      { product: "Spinosad 45 SC", dose: L("0.3 ml per litre water") }],
    risk: { tMin: 18, tMax: 32, rhMin: 50, med: 40, high: 70 },
  },
  {
    id: "gram-wilt", crops: ["gram", "tur"], name: L("Fusarium wilt"), kind: "fungus",
    symptoms: ["wilting", "yellowing", "rot"],
    look: L("Plants droop and dry in patches; split stem shows brown-black streaks inside."),
    prevent: [L("Wilt-resistant varieties; deep summer ploughing"), L("Crop rotation — no gram for 3 years in sick fields")],
    organic: [L("Treat seed with Trichoderma 10 g per kg"), L("Apply Trichoderma-enriched farmyard manure")],
    chemical: [{ product: "Carboxin 37.5% + Thiram 37.5% WS", dose: L("2.5 g per kg seed (seed treatment)") }],
  },
  {
    id: "ymv", crops: ["moong", "soybean", "urad"], name: L("Yellow mosaic virus"), kind: "virus",
    symptoms: ["mosaic", "yellowing", "stunted"],
    look: L("Bright yellow and green patches on leaves; spread by whitefly. Virus cannot be cured."),
    prevent: [L("Resistant varieties; remove infected plants early"), L("Yellow sticky traps 10 per acre")],
    organic: [L("Neem oil 1500 ppm @ 5 ml per litre to reduce whitefly")],
    chemical: [{ product: "Thiamethoxam 25 WG", dose: L("0.2 g per litre (controls whitefly vector)") }],
  },
  // ---------------- Potato & Tomato ----------------
  {
    id: "late-blight", crops: ["potato", "tomato"], name: L("Late blight"), kind: "fungus",
    symptoms: ["spots", "rot", "wilting"],
    look: L("Water-soaked dark patches on leaf edges, white mould underneath in the morning; spreads very fast in fog."),
    prevent: [L("Spray mancozeb before the disease appears when foggy weather is forecast"), L("Healthy seed tubers; avoid overhead irrigation")],
    organic: [L("Remove and bury infected plants")],
    chemical: [{ product: "Mancozeb 75 WP", dose: L("2.5 g per litre (preventive)") },
      { product: "Metalaxyl 8% + Mancozeb 64% WP", dose: L("2.5 g per litre (after disease appears)") },
      { product: "Cymoxanil 8% + Mancozeb 64% WP", dose: L("3 g per litre water") }],
    risk: { tMin: 10, tMax: 25, rhMin: 90, med: 12, high: 20 },
  },
  {
    id: "early-blight", crops: ["potato", "tomato"], name: L("Early blight"), kind: "fungus",
    symptoms: ["spots", "yellowing"],
    look: L("Brown spots with concentric rings (target board) on older leaves first."),
    prevent: [L("Balanced fertilizer; remove lower infected leaves"), L("Crop rotation")],
    organic: [L("Neem oil 5 ml per litre every 7 days")],
    chemical: [{ product: "Mancozeb 75 WP", dose: L("2.5 g per litre water") },
      { product: "Azoxystrobin 23 SC", dose: L("1 ml per litre water") }],
    risk: { tMin: 24, tMax: 30, rhMin: 85, med: 18, high: 30 },
  },
  {
    id: "tomato-leafcurl", crops: ["tomato"], name: L("Leaf curl virus"), kind: "virus",
    symptoms: ["curling", "stunted", "yellowing"],
    look: L("Leaves curl upward, become small and thick; plants bushy and stunted. Spread by whitefly."),
    prevent: [L("Raise nursery under insect net; resistant hybrids"), L("Yellow sticky traps; remove infected plants")],
    organic: [L("Neem oil 5 ml per litre; maize as border crop")],
    chemical: [{ product: "Diafenthiuron 50 WP", dose: L("1.2 g per litre (whitefly control)") }],
  },
  // ---------------- Onion ----------------
  {
    id: "onion-thrips", crops: ["onion"], name: L("Onion thrips"), kind: "insect",
    symptoms: ["stripes", "curling", "insects"],
    look: L("Silvery-white streaks on leaves, tips dry and twist; tiny insects between leaves."),
    prevent: [L("Blue sticky traps; maize or wheat barrier rows")],
    organic: [L("Neem oil 5 ml per litre with sticker")],
    chemical: [{ product: "Fipronil 5 SC", dose: L("1.5 ml per litre water") },
      { product: "Spinetoram 11.7 SC", dose: L("0.9 ml per litre water") }],
    risk: { tMin: 25, tMax: 35, rhMin: 0, med: 40, high: 70 },
  },
  {
    id: "onion-purpleblotch", crops: ["onion"], name: L("Purple blotch"), kind: "fungus",
    symptoms: ["spots"],
    look: L("Small white spots that grow into purple patches with yellow border on leaves."),
    prevent: [L("Crop rotation; good drainage")],
    organic: [L("Trichoderma seedling dip")],
    chemical: [{ product: "Mancozeb 75 WP", dose: L("2.5 g per litre with sticker") },
      { product: "Tebuconazole 25.9 EC", dose: L("1 ml per litre water") }],
    risk: { tMin: 20, tMax: 30, rhMin: 85, med: 18, high: 30 },
  },
  // ---------------- Cotton ----------------
  {
    id: "cotton-pbw", crops: ["cotton"], name: L("Pink bollworm"), kind: "insect",
    symptoms: ["fruitdamage", "insects"],
    look: L("Rosette (twisted, half-open) flowers; pink larvae inside green bolls; stained lint."),
    prevent: [L("Pheromone traps 5 per acre; destroy crop residue after last picking"), L("Do not extend the crop beyond December")],
    organic: [L("Pick and destroy rosette flowers"), L("Release Trichogramma bactrae cards")],
    chemical: [{ product: "Emamectin benzoate 5 SG", dose: L("0.4 g per litre water") },
      { product: "Profenofos 50 EC", dose: L("2 ml per litre water"), note: L("Highly toxic — wear protection") }],
  },
  {
    id: "cotton-whitefly", crops: ["cotton", "tomato", "soybean", "moong"], name: L("Whitefly"), kind: "insect",
    symptoms: ["insects", "yellowing", "curling"],
    look: L("Tiny white flies under leaves that fly up when touched; sticky leaves with black mould."),
    prevent: [L("Yellow sticky traps 10 per acre; remove weed hosts")],
    organic: [L("Neem oil 1500 ppm @ 5 ml per litre")],
    chemical: [{ product: "Diafenthiuron 50 WP", dose: L("1.2 g per litre water") },
      { product: "Afidopyropen 50 DC", dose: L("1.5 ml per litre water") }],
    risk: { tMin: 26, tMax: 36, rhMin: 50, med: 40, high: 70 },
  },
  {
    id: "cotton-jassid", crops: ["cotton"], name: L("Jassid (leafhopper)"), kind: "insect",
    symptoms: ["curling", "yellowing", "insects"],
    look: L("Leaf edges turn yellow then reddish and curl down; green insects walk sideways."),
    prevent: [L("Hairy (jassid-tolerant) varieties")],
    organic: [L("Neem oil 5 ml per litre")],
    chemical: [{ product: "Flonicamid 50 WG", dose: L("0.3 g per litre water") }],
  },
  // ---------------- Others ----------------
  {
    id: "soy-girdle", crops: ["soybean"], name: L("Girdle beetle"), kind: "insect",
    symptoms: ["wilting", "insects"],
    look: L("Two rings cut around the stem; leaves above the ring wilt and dry."),
    prevent: [L("Avoid dense sowing; remove affected plant parts")],
    organic: [L("Destroy wilted branches with larvae")],
    chemical: [{ product: "Thiacloprid 21.7 SC", dose: L("1.5 ml per litre water") }],
  },
  {
    id: "gn-tikka", crops: ["groundnut"], name: L("Tikka leaf spot"), kind: "fungus",
    symptoms: ["spots", "yellowing"],
    look: L("Round dark brown spots with yellow halo on leaves; leaves fall early."),
    prevent: [L("Crop rotation; remove volunteer plants")],
    organic: [L("Spray Pseudomonas 10 g per litre")],
    chemical: [{ product: "Hexaconazole 5 EC", dose: L("2 ml per litre water") },
      { product: "Tebuconazole 25.9 EC", dose: L("1 ml per litre water") }],
    risk: { tMin: 22, tMax: 30, rhMin: 85, med: 20, high: 36 },
  },
  {
    id: "cane-esb", crops: ["sugarcane"], name: L("Early shoot borer"), kind: "insect",
    symptoms: ["deadheart"],
    look: L("Central leaf of young shoots dries and pulls out easily with a bad smell."),
    prevent: [L("Early planting; light earthing up"), L("Trash mulching")],
    organic: [L("Release Trichogramma chilonis cards")],
    chemical: [{ product: "Chlorantraniliprole 18.5 SC", dose: L("150 ml per acre as soil drench") }],
  },
  {
    id: "cane-redrot", crops: ["sugarcane"], name: L("Red rot"), kind: "fungus",
    symptoms: ["rot", "yellowing", "wilting"],
    look: L("Top leaves dry; split cane shows red tissue with white bands and sour smell."),
    prevent: [L("Plant healthy setts of resistant varieties; no ratoon from infected crop")],
    organic: [L("Uproot and burn affected clumps; treat setts with Trichoderma")],
    chemical: [{ product: "Thiophanate-methyl 70 WP", dose: L("1 g per litre (sett dip for 10 minutes)") }],
  },
  {
    id: "bajra-downy", crops: ["bajra"], name: L("Downy mildew (green ear)"), kind: "fungus",
    symptoms: ["yellowing", "stunted", "stripes"],
    look: L("Yellow streaks on leaves with white growth underneath; ears turn into leafy green structures."),
    prevent: [L("Resistant hybrids; seed treatment with metalaxyl")],
    organic: [L("Pull out and destroy infected plants early")],
    chemical: [{ product: "Metalaxyl 35 WS", dose: L("6 g per kg seed (seed treatment)") }],
  },
  {
    id: "n-deficiency", crops: ["wheat", "paddy", "maize", "bajra", "sugarcane", "cotton", "mustard"], name: L("Nitrogen deficiency"), kind: "nutrient",
    symptoms: ["yellowing", "stunted"],
    look: L("Older lower leaves turn pale yellow from the tip; whole plant light green and thin."),
    prevent: [L("Apply nitrogen in splits as per soil test")],
    organic: [L("Add farmyard manure or vermicompost; grow green manure")],
    chemical: [{ product: "Urea (46% N)", dose: L("Top-dress 20–25 kg per acre when soil is moist") }],
  },
];

export const problemsFor = (cropId: string) => PROBLEMS.filter((p) => p.crops.includes(cropId));

export function rankBySymptoms(cropId: string, picked: Symptom[]) {
  return problemsFor(cropId)
    .map((p) => {
      const hit = p.symptoms.filter((s) => picked.includes(s)).length;
      const score = picked.length ? hit / (picked.length + p.symptoms.length - hit) : 0;
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

export type RiskLevel = "low" | "medium" | "high";

/** Weather-driven disease/pest risk: counts hours that suit the pathogen around now. */
export function weatherRisk(p: Problem, w: Weather, now = new Date()): { level: RiskLevel; hours: number } {
  if (!p.risk) return { level: "low", hours: 0 };
  const r = p.risk;
  if (r.months && !r.months.includes(now.getMonth() + 1)) return { level: "low", hours: 0 };
  const i = nowIndex(w);
  let hours = 0;
  for (let k = Math.max(0, i - 48); k < Math.min(w.hourly.time.length, i + 48); k++) {
    const t = w.hourly.temp[k], rh = w.hourly.rh[k];
    if (t >= r.tMin && t <= r.tMax && rh >= r.rhMin) hours++;
  }
  return { level: hours >= r.high ? "high" : hours >= r.med ? "medium" : "low", hours };
}
