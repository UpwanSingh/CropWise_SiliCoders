import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { gateway, generateText, type LanguageModel } from "ai";

/**
 * Model routing:
 *  1. Google Gemini with a free AI Studio key (GOOGLE_GENERATIVE_AI_API_KEY). Free-tier quotas are per model
 *     and small (e.g. 20 requests/day on the newest Flash), so every call walks a list of models and skips any
 *     that are out of quota. Chat uses the high-quota Flash-Lite models first; photos use the strongest first.
 *  2. Vercel AI Gateway (OIDC / AI_GATEWAY_API_KEY) when billing is enabled.
 *  3. Nothing left → the route answers 503 "ai_busy" and the phone falls back to the free in-browser model.
 */
export const TEXT_MODEL = process.env.CW_TEXT_MODEL || "google/gemini-3.7-flash";
export const VISION_MODEL = process.env.CW_VISION_MODEL || "google/gemini-3.7-flash";

const list = (env: string | undefined, fallback: string[]) =>
  (env || "").split(",").map((s) => s.trim()).filter(Boolean).concat(fallback);

const CHAT_MODELS = list(process.env.CW_GOOGLE_CHAT_MODELS, [
  "gemini-3.5-flash-lite", "gemini-3.1-flash-lite-preview", "gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.6-flash",
  "gemini-3.8-flash",
]);
const VISION_MODELS = list(process.env.CW_GOOGLE_VISION_MODELS, [
  "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite-preview",
]);

const googleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
const google = googleKey ? createGoogleGenerativeAI({ apiKey: googleKey }) : null;

export type Provider = "google" | "gateway" | "free";

/** model -> time until which it is skipped (quota used up, or not available for this key) */
const skipUntil = new Map<string, number>();

const errText = (e: unknown) => {
  const parts: string[] = [];
  let cur: unknown = e;
  for (let i = 0; i < 4 && cur; i++) {
    parts.push(cur instanceof Error ? cur.message : String(cur));
    cur = (cur as { lastError?: unknown; cause?: unknown }).lastError ?? (cur as { cause?: unknown }).cause;
  }
  return parts.join(" | ");
};
const isQuota = (m: string) => /quota|RESOURCE_EXHAUSTED|429|rate limit/i.test(m);
const isOverloaded = (m: string) => /high demand|overloaded|503|UNAVAILABLE|try again later|timeout|timed out|aborted|ECONNRESET|fetch failed/i.test(m);
const isUnavailable = (m: string) =>
  /not found|404|not supported|is not available|no longer available|permission|403|deprecated|retired/i.test(m);

function retryAfterMs(m: string) {
  const h = /retry in (?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?/i.exec(m);
  if (!h) return 60 * 60 * 1000;
  const ms = ((Number(h[1]) || 0) * 3600 + (Number(h[2]) || 0) * 60 + (Number(h[3]) || 0)) * 1000;
  return Math.max(60 * 1000, ms);
}

export class AIBusyError extends Error {}

/** Run fn with the first Google model that still has quota; skip exhausted or unknown models. */
async function withGoogle<T>(kind: "chat" | "vision", fn: (m: LanguageModel) => Promise<T>): Promise<T> {
  const models = kind === "chat" ? CHAT_MODELS : VISION_MODELS;
  let lastErr: unknown;
  for (const id of models) {
    if ((skipUntil.get(id) ?? 0) > Date.now()) continue;
    try {
      return await fn(google!(id)); // each attempt is bounded by the caller's abort signal
    } catch (e) {
      const m = errText(e);
      if (isQuota(m)) skipUntil.set(id, Date.now() + retryAfterMs(m));
      else if (isOverloaded(m)) skipUntil.set(id, Date.now() + 2 * 60 * 1000); // temporary: try the next model
      else if (isUnavailable(m)) skipUntil.set(id, Date.now() + 24 * 3600 * 1000);
      else skipUntil.set(id, Date.now() + 5 * 60 * 1000); // unknown error: never fail the farmer on one model
      console.warn("model skipped", id, m.slice(0, 160));
      lastErr = e;
    }
  }
  throw new AIBusyError(errText(lastErr).slice(0, 300) || "all models busy");
}

let gw: { ok: boolean; at: number } | null = null;
async function gatewayOK() {
  if (gw && Date.now() - gw.at < 10 * 60 * 1000) return gw.ok;
  try {
    await generateText({ model: gateway("google/gemini-3.5-flash-lite"), prompt: "Reply OK", maxOutputTokens: 8, abortSignal: AbortSignal.timeout(8000), maxRetries: 0 });
    gw = { ok: true, at: Date.now() };
  } catch {
    gw = { ok: false, at: Date.now() };
  }
  return gw.ok;
}

/** No test calls to Google (they would eat the tiny free quota): a key means Google is the provider. */
export async function aiStatus(): Promise<{ provider: Provider; models?: string[] }> {
  if (process.env.CW_AI === "free") return { provider: "free" };
  if (google) {
    const now = Date.now();
    return { provider: "google", models: CHAT_MODELS.filter((m) => (skipUntil.get(m) ?? 0) <= now).slice(0, 3) };
  }
  return { provider: (await gatewayOK()) ? "gateway" : "free" };
}

/** generate with the best available model; throws AIBusyError when nothing is left */
export async function runAI<T>(kind: "chat" | "vision", fn: (m: LanguageModel) => Promise<T>): Promise<T> {
  if (process.env.CW_AI === "free") throw new AIBusyError("forced-free");
  if (google) return withGoogle(kind, fn);
  if (await gatewayOK()) return fn(gateway(kind === "chat" ? TEXT_MODEL : VISION_MODEL));
  throw new AIBusyError("no server AI configured");
}

export const hasServerAI = async () => !!google || (await gatewayOK());

export { farmerInstructions, LANG_FULL } from "@/lib/prompt";
