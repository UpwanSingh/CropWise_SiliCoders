import { L } from "./l";

/** Curated central schemes for farmers (no public API exists). Last reviewed: Dec 2026. */

export type Answers = {
  ownsLand: boolean;
  acres: number;
  age: number;
  taxPayer: boolean;
  govtJob: boolean;
};

export type Scheme = {
  id: string;
  name: string;
  short: string;
  icon: string;
  benefit: string;
  who: string;
  docs: string[];
  how: string;
  url: string;
  helpline?: string;
  eligible: (a: Answers) => boolean | "maybe";
  deadline?: { md: string; label: string }[];
};

export const SCHEMES: Scheme[] = [
  {
    id: "pmkisan", name: "PM-KISAN", short: L("₹6,000 a year income support"), icon: "💰",
    benefit: L("₹6,000 per year in three instalments of ₹2,000, paid directly to your bank account."),
    who: L("Farmer families who own cultivable land. Not for income-tax payers, government employees, or pensioners getting ₹10,000+ a month."),
    docs: [L("Aadhaar card"), L("Land records (khatauni / 7-12)"), L("Bank passbook linked to Aadhaar")],
    how: L("Register on the PM-KISAN portal or at a Common Service Centre (CSC). Complete e-KYC with OTP or face authentication."),
    url: "https://pmkisan.gov.in/", helpline: "155261",
    eligible: (a) => (a.ownsLand && !a.taxPayer && !a.govtJob ? true : false),
  },
  {
    id: "pmfby", name: "PMFBY", short: L("Crop insurance at 1.5–2% premium"), icon: "🛡️",
    benefit: L("Insurance against drought, flood, pests and hailstorm. You pay only 2% (kharif), 1.5% (rabi) or 5% (cash crops) of sum insured."),
    who: L("All farmers, including tenants and sharecroppers, growing notified crops in notified areas."),
    docs: [L("Aadhaar card"), L("Bank passbook"), L("Land record or tenancy / sowing certificate"), L("Sowing declaration")],
    how: L("Apply through your bank, CSC, the PMFBY portal or the Crop Insurance app before the cut-off date. Report crop loss within 72 hours."),
    url: "https://pmfby.gov.in/", helpline: "14447",
    eligible: () => true,
    deadline: [{ md: "12-31", label: L("Rabi enrolment closes") }, { md: "07-31", label: L("Kharif enrolment closes") }],
  },
  {
    id: "kcc", name: L("Kisan Credit Card"), short: L("Crop loan at 4% interest"), icon: "💳",
    benefit: L("Short-term crop loan up to ₹3 lakh at 7% interest; 3% extra subvention for prompt repayment makes it 4%. No collateral up to ₹2 lakh."),
    who: L("Owner farmers, tenant farmers, sharecroppers, and fishery or animal husbandry farmers."),
    docs: [L("Aadhaar card"), L("Land records"), L("Passport photo"), L("Filled KCC form (one page)")],
    how: L("Apply at any bank branch or through the PM-KISAN portal KCC form. Banks must decide within 14 days."),
    url: "https://www.myscheme.gov.in/schemes/kcc",
    eligible: () => true,
  },
  {
    id: "shc", name: L("Soil Health Card"), short: L("Free soil test for your field"), icon: "🧪",
    benefit: L("Free lab test of 12 soil parameters with crop-wise fertilizer advice. Saves 8–10% fertilizer cost on average."),
    who: L("All farmers."),
    docs: [L("Aadhaar card"), L("Field location / survey number")],
    how: L("Contact your agriculture officer or KVK, or apply on the Soil Health Card portal. Collect the sample after harvest, before sowing."),
    url: "https://soilhealth.dac.gov.in/",
    eligible: () => true,
  },
  {
    id: "maandhan", name: "PM Kisan Maandhan", short: L("₹3,000/month pension after 60"), icon: "👴",
    benefit: L("Pension of ₹3,000 per month after age 60. You pay ₹55–200 per month; the government pays an equal amount."),
    who: L("Small and marginal farmers aged 18–40 with up to 2 hectares (about 5 acres)."),
    docs: [L("Aadhaar card"), L("Bank passbook"), L("Land records")],
    how: L("Enrol at a Common Service Centre (CSC)."),
    url: "https://maandhan.in/",
    eligible: (a) => (a.age >= 18 && a.age <= 40 && a.acres <= 5 && !a.taxPayer && !a.govtJob ? true : false),
  },
  {
    id: "kusum", name: "PM-KUSUM", short: L("Solar pump with up to 60% subsidy"), icon: "☀️",
    benefit: L("Solar irrigation pump: 30% central + 30% state subsidy; bank loan for 30%; you pay about 10%. Sell extra power to the grid."),
    who: L("Individual farmers, groups, FPOs, cooperatives."),
    docs: [L("Aadhaar card"), L("Land records"), L("Bank passbook"), L("Passport photo")],
    how: L("Apply on your state's renewable energy / agriculture department portal when applications open."),
    url: "https://pmkusum.mnre.gov.in/",
    eligible: (a) => (a.ownsLand ? true : "maybe"),
  },
  {
    id: "pmksy", name: L("Drip & sprinkler subsidy (PMKSY)"), short: L("55% subsidy on drip irrigation"), icon: "💧",
    benefit: L("Subsidy of 55% for small and marginal farmers and 45% for others on drip or sprinkler systems. Saves 30–50% water."),
    who: L("All farmers with land and a water source."),
    docs: [L("Aadhaar card"), L("Land records"), L("Bank passbook"), L("Quotation from registered supplier")],
    how: L("Apply on your state horticulture / agriculture department portal."),
    url: "https://pmksy.gov.in/",
    eligible: (a) => (a.ownsLand ? true : false),
  },
  {
    id: "enam", name: "e-NAM", short: L("Sell to buyers across India online"), icon: "🏪",
    benefit: L("Online trading in 1,500+ mandis; transparent bidding and payment to your bank account."),
    who: L("All farmers and FPOs."),
    docs: [L("Aadhaar card"), L("Bank passbook")],
    how: L("Register on the e-NAM portal or app, or at your e-NAM mandi gate."),
    url: "https://enam.gov.in/",
    eligible: () => true,
  },
  {
    id: "agristack", name: L("Farmer ID (AgriStack)"), short: L("One ID for all farm schemes"), icon: "🪪",
    benefit: L("A digital Farmer ID linked to your land records. Needed for faster PM-KISAN, crop insurance and loans."),
    who: L("All landowning farmers."),
    docs: [L("Aadhaar card"), L("Land records"), L("Mobile number linked to Aadhaar")],
    how: L("Register at a village camp, CSC or your state's Farmer Registry portal."),
    url: "https://agristack.gov.in/",
    eligible: (a) => (a.ownsLand ? true : "maybe"),
  },
];

export function nextDeadline(md: string, now = new Date()) {
  const y = now.getFullYear();
  let d = new Date(`${y}-${md}T23:59:59`);
  if (d < now) d = new Date(`${y + 1}-${md}T23:59:59`);
  return { date: d, days: Math.ceil((d.getTime() - now.getTime()) / 864e5) };
}

export const HELPLINES = [
  { name: L("Kisan Call Centre"), number: "1800-180-1551", note: L("Free · 6 am–10 pm · 22 languages · any farm question") },
  { name: L("PM-KISAN helpline"), number: "155261", note: L("Payment status, e-KYC, registration") },
  { name: L("Crop insurance (PMFBY)"), number: "14447", note: L("Report crop loss within 72 hours") },
  { name: L("Soil Health Card"), number: "1800-180-1551", note: L("Ask for nearest soil testing lab") },
  { name: L("Animal husbandry / vet emergency"), number: "1962", note: L("Mobile veterinary unit in many states") },
];
