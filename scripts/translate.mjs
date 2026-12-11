#!/usr/bin/env node
/**
 * Extracts every t("…") / L("…") string from src/ and fills src/locales/<lang>.json
 * with machine translations (only missing keys). Re-run after adding UI text:
 *   node scripts/translate.mjs            # all languages
 *   node scripts/translate.mjs hi mr      # some languages
 * Uses AI_GATEWAY_API_KEY / Vercel OIDC if TRANSLATE_ENDPOINT is not set; defaults to the
 * free OpenAI-compatible Pollinations endpoint. Human review of agri terms is recommended.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(SRC, "locales");
const ENDPOINT = process.env.TRANSLATE_ENDPOINT || "https://text.pollinations.ai/openai";
const MODEL = process.env.TRANSLATE_MODEL || "openai";

const LANGS = {
  hi: "Hindi (Devanagari)", mr: "Marathi (Devanagari)", pa: "Punjabi (Gurmukhi script)", gu: "Gujarati",
  bn: "Bengali", ta: "Tamil", te: "Telugu", kn: "Kannada",
};

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "locales" ? [] : walk(p);
    return /\.(tsx?|jsx?)$/.test(d.name) ? [p] : [];
  });
}

function extract() {
  const keys = new Set();
  const str = /"((?:[^"\\\n]|\\.)+)"/g;
  for (const f of walk(SRC)) {
    const s = fs.readFileSync(f, "utf8");
    for (const m of s.matchAll(/\b[tL]\(\s*"((?:[^"\\\n]|\\.)+)"/g)) keys.add(JSON.parse(`"${m[1]}"`));
    // t({ low: "Low", ... }[x]) lookup tables
    for (const m of s.matchAll(/\bt\(\s*\{([^}]*)\}\s*\[/g)) for (const v of m[1].matchAll(str)) keys.add(JSON.parse(`"${v[1]}"`));
  }
  return [...keys].filter((k) => /[a-zA-Z]/.test(k)).sort();
}

const placeholders = (s) => (s.match(/\{\w+\}/g) || []).sort().join(",");

let last = 0;
const GAP = Number(process.env.GAP_MS || 47000);
async function pace() {
  const wait = last + GAP - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
}

async function translateBatch(lang, batch) {
  const prompt = `Translate these mobile-app strings for Indian farmers into ${LANGS[lang]}.
Rules:
- Simple, everyday village words a farmer uses; short; natural, not literal or bookish.
- Keep {placeholders} exactly as they are (do not translate text inside braces).
- Keep these as-is: numbers, ₹, °C, km, mm, kg, %, MSP, DAP, SSP, MOP, NPK, PM-KISAN, PMFBY, KCC, e-NAM, CSC, KVK, ET₀, pH, chemical/product names (e.g. Mancozeb 75 WP), phone numbers, URLs.
- Crop names: use the common local name (e.g. Hindi: गेहूं, धान, सरसों, चना).
Return ONLY a JSON object mapping each original English string to its translation.

${JSON.stringify(batch)}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await pace();
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: MODEL, messages: [{ role: "user", content: prompt }], response_format: { type: "json_object" } }),
        signal: AbortSignal.timeout(180000),
      });
      if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
      const j = await r.json();
      let txt = j.choices?.[0]?.message?.content || "";
      txt = txt.replace(/^```(json)?/m, "").replace(/```\s*$/m, "");
      const obj = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
      const out = {};
      for (const k of batch) {
        const v = obj[k];
        if (typeof v === "string" && v.trim() && placeholders(v) === placeholders(k)) out[k] = v.trim();
      }
      return out;
    } catch (e) {
      console.warn(`  ${lang} retry ${attempt + 1}: ${String(e).slice(0, 160)}`);
      // pace() handles the spacing
    }
  }
  return {};
}

async function run() {
  const keys = extract();
  console.log(`${keys.length} strings found`);
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LANGS);
  for (const lang of want) {
    const file = path.join(OUT, `${lang}.json`);
    const cur = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    const missing = keys.filter((k) => !cur[k]);
    console.log(`${lang}: ${missing.length} missing`);
    const batches = [];
    const SIZE = Number(process.env.BATCH || 110);
    for (let i = 0; i < missing.length; i += SIZE) batches.push(missing.slice(i, i + SIZE));
    let done = 0;
    const POOL = Number(process.env.POOL || 1);
    for (let i = 0; i < batches.length; i += POOL) {
      const res = await Promise.all(batches.slice(i, i + POOL).map((b) => translateBatch(lang, b)));
      for (const r of res) Object.assign(cur, r), (done += Object.keys(r).length);
      const sorted = Object.fromEntries(Object.keys(cur).filter((k) => keys.includes(k)).sort().map((k) => [k, cur[k]]));
      fs.writeFileSync(file, JSON.stringify(sorted, null, 1) + "\n");
    }
    console.log(`${lang}: +${done}, now ${Object.keys(cur).length}/${keys.length}`);
  }
}

run();
