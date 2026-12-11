import { L } from "./l";

/**
 * Pesticides banned or restricted in India (CIB&RC / Gazette orders incl. the 2018 order banning 12
 * and phasing out 6 by Dec 2020, and S.O. 4294(E), Oct 2023).
 * Sources: APEDA Farmer Connect banned list, Spices Board list, Wikipedia list dated 31 Mar 2024.
 * Status changes — verify on the CIB&RC website before relying on it.
 */
export const BANNED = [
  "Aldrin", "Benzene Hexachloride (BHC)", "Calcium cyanide", "Carbaryl", "Chlordane", "Chlorobenzilate",
  "Dibromochloropropane", "Dicofol", "Dieldrin", "Dinocap", "Endosulfan", "Endrin", "Ethyl mercury chloride",
  "Ethyl parathion", "Heptachlor", "Lindane", "Maleic hydrazide", "Methomyl", "Methyl parathion",
  "Menazon", "Nitrofen", "Paraquat dimethyl sulphate", "Pentachloronitrobenzene", "Pentachlorophenol",
  "Phenyl mercury acetate", "Sodium methane arsonate", "Tetradifon", "Toxaphene", "Trichlorfon",
  "Phosphamidon", "Fenthion", "Alachlor", "Dichlorvos", "Phorate", "Triazophos", "Trichloro acetic acid",
  "Benomyl", "Diazinon", "Fenarimol", "Linuron", "Methoxy ethyl mercury chloride", "Thiometon",
  "Tridemorph", "Trifluralin", "Sodium cyanide",
];

export const RESTRICTED = [
  { name: "Carbofuran", rule: L("Only 3% granule formulation allowed") },
  { name: "Chlorpyrifos", rule: L("Not allowed on ber, citrus and tobacco") },
  { name: "Mancozeb", rule: L("Not on guava, jowar and tapioca") },
  { name: "Captafol", rule: L("Only as seed dressing") },
  { name: "Aluminium phosphide", rule: L("Only by licensed pest control operators") },
  { name: "Glyphosate", rule: L("Only by licensed pest control operators") },
  { name: "Methyl bromide", rule: L("Only by licensed pest control operators") },
  { name: "DDT", rule: L("Public health use only") },
  { name: "Monocrotophos", rule: L("Not on vegetables; 36% SL phased out") },
  { name: "Fenitrothion", rule: L("Only for locust control") },
];

export const SAFETY = [
  L("Wear gloves, mask, full sleeves and boots while mixing and spraying"),
  L("Spray with the wind behind you; never spray against the wind"),
  L("Do not eat, drink or smoke while spraying; wash hands and clothes after"),
  L("Keep children and animals away; never reuse empty pesticide bottles"),
  L("Follow the waiting period (PHI) on the label before harvest"),
  L("If someone feels dizzy or vomits after spraying, take them to a doctor with the pesticide label"),
];

export function isBanned(text: string) {
  const t = text.toLowerCase();
  return BANNED.filter((b) => t.includes(b.toLowerCase().split(" (")[0]));
}
