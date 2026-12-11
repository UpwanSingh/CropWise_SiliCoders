# CropWise — farm advice for today

A free, offline-first farm advisor for small and marginal farmers in India, in 9 languages.
Instead of raw weather numbers and price tables, CropWise tells a farmer **what to do today** on
their own field — and why.

**Live:** https://cropwise-xi.vercel.app

## What it does

| Screen | What the farmer gets |
|---|---|
| **Today** | A ranked action list for their farm: spray window (wind 3–15 km/h, no rain for 6 h, < 32 °C), irrigation need per crop from FAO-56 water balance (ET₀ × Kc vs rain and soil moisture), frost / heat-stress / heavy-rain / wind alerts, weather-driven pest & disease risk, crop-insurance deadline countdown, tasks due this week. One tap reads it all aloud. |
| **Crop doctor** | Photo diagnosis (AI vision, top-3 with confidence, IPM treatment, banned-pesticide filter) **and** an offline symptom checker over a 32-problem knowledge base for 15 crops — prevention → organic → chemical with label doses. |
| **Mandi** | Live Agmarknet prices for their state, ranked by **money in hand** after transport (₹/q/km) and commission, with distance, MSP comparison and a price trend. |
| **Ask** | Voice-first assistant in their language that already knows their location, crops, crop stage, soil and forecast. Safety rules: neutral advice, generic molecules only, never banned pesticides, escalate to Kisan Call Centre. |
| **My crops** | Stage timeline and a dated day-by-day plan (irrigation at critical stages, fertilizer splits, scouting, harvest) with tick-off. |
| **Weather** | 48-hour spray-window strip, hourly and 7-day forecast, soil-moisture gauge, ET₀. |
| **Calculators** | Fertilizer bags (urea / DAP or SSP / MOP) from Soil Health Card values with split dates and cost; profit per acre with break-even vs MSP; KCC interest. |
| **What to sow next** | Crops ranked for their soil, pH, water source, rotation and profit. |
| **Schemes** | Eligibility check for PM-KISAN, PMFBY, KCC, Soil Health Card, Maandhan, PM-KUSUM, PMKSY, e-NAM, AgriStack — documents, how to apply, deadlines. |
| **Crop damaged?** | PMFBY claim helper: 72-hour countdown, geotagged + time-stamped photos saved on the phone (works offline), how to report (14447, Crop Insurance app, bank), complaint number, ready report to send by SMS/WhatsApp. Today raises it automatically after heavy rain or hail. |
| **Farm diary** | One-tap spending and income per crop → real profit, cost per acre, average sale price. Shareable for KCC applications. |
| **My animals** | Heat-stress (THI) alerts for cows, buffaloes and goats from the forecast, cold-night care, vaccination calendar (FMD, HS, BQ, LSD, Brucellosis, PPR, ET, deworming) with due reminders on Today, mobile vet 1962. |
| **Helplines & safety** | One-tap calls (KCC 1800-180-1551, PM-KISAN 155261, PMFBY 14447), banned-pesticide checker, spraying safety. |

Built for cheap phones and weak networks:
- **Light:** first install ≈ 0.9 MB (≈ 300 KB compressed); body text uses the phone's built-in Indic fonts; only the
  chosen language pack is downloaded; no AI library on the phone.
- **Offline-first:** installable PWA; Today's advice keeps working from the last 8-day forecast; plans, calculators,
  diary, claims and the symptom checker need no network; crop-doctor photos taken offline are diagnosed
  automatically when the network returns.
- **No data? Use SMS:** sharing falls back to SMS when offline; every helpline is one tap.
- No account: the farm profile and photos stay on the phone.

Also: harvest-window advice (next 3 dry days), missed critical-irrigation alerts, seed rate per acre for every crop,
and Soil Health Card scanning (photo → values) in the fertilizer calculator.

Languages: English, हिन्दी, मराठी, ਪੰਜਾਬੀ, ગુજરાતી, বাংলা, தமிழ், తెలుగు, ಕನ್ನಡ.

## Data sources

| Data | Source | Notes |
|---|---|---|
| Weather, soil moisture, ET₀ | [Open-Meteo](https://open-meteo.com) (CC BY 4.0) | Called from the phone, cached for offline |
| Village search | Open-Meteo geocoding (GeoNames) | |
| GPS → district/state | BigDataCloud client reverse geocoding | Browser-only free tier |
| Mandi prices + history | [data.gov.in Agmarknet](https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi) (GODL-India) | data.gov.in blocks cloud IPs, so the phone calls it directly |
| MSP | Kharif 2026-27 (CCEA 13 May 2026), Rabi RMS 2027-28 (CCEA 30 Sep 2026) | `src/lib/crops.ts` |
| Fertilizer MRP | Urea ₹266.50/45 kg, DAP ₹1,350/50 kg | `src/lib/fertilizer.ts` |
| Banned pesticides | CIB&RC / Gazette orders (2018, S.O. 4294(E) Oct 2023) | `src/lib/pesticides.ts` |

Agronomy (stages, FAO-56 Kc, critical irrigation, NPK, IPM) follows ICAR/SAU package-of-practice ranges and
is general guidance — the app tells farmers to follow their state's package of practices and product labels.

## AI

The app picks the first AI option that works (checked automatically, re-checked every few hours):

1. **Google Gemini, free key (recommended)** — create a free key at https://aistudio.google.com/apikey (no card
   needed) and add it to the Vercel project as `GOOGLE_GENERATIVE_AI_API_KEY`, then redeploy. Turns on photo
   diagnosis and the better chat. The newest Flash model the key can use is picked automatically
   (override with `CW_GOOGLE_MODEL`).
2. **Vercel AI Gateway** — works through OIDC once a payment method is added to the Vercel team.
3. **Free keyless fallback** — chat runs on Pollinations **from the farmer's phone** (each phone has its own free
   quota); photo diagnosis falls back to the offline symptom checker.

Settings → "About this app" shows whether photo diagnosis is on.

## Run locally

```bash
npm install
npx vercel link          # once, to use the AI Gateway locally
npx vercel env pull      # writes VERCEL_OIDC_TOKEN to .env.local (valid 12 h)
npm run dev
```

Optional env vars: `GOOGLE_GENERATIVE_AI_API_KEY`, `CW_GOOGLE_MODEL`, `AI_GATEWAY_API_KEY`, `CW_TEXT_MODEL`, `CW_VISION_MODEL`, `CW_AI=free` (force free mode),
`NEXT_PUBLIC_DATA_GOV_IN_KEY` (free personal key from data.gov.in; the published sample key is the default).

Translations: UI text is written in English with `t("…")` / `L("…")`. After adding text run
`node scripts/translate.mjs` (fills missing keys) and `python3 scripts/check-locale.py <lang>`.

## Deploy

```bash
npx vercel deploy --prod
```

## Tech

Next.js 16 (App Router, Turbopack, Cache Components), React 19, Tailwind CSS 4, AI SDK 7, Serwist (PWA),
TypeScript. Fonts: Hind + Baloo 2 (Devanagari/Latin) and Noto Sans for other Indic scripts.

## Security notes

The hackathon version had secrets committed (a Sarvam AI key, an OpenWeather key and MongoDB `root:root`
credentials). They were removed from this fork's code **and history**, but they were public in the original
repository, so they must be treated as leaked: **rotate the Sarvam and OpenWeather keys and change the MongoDB
password / delete that Atlas user.** The new app has no server-side secrets at all.

---

Originally built at a hackathon by team SiliCoders; rebuilt as a production app.
