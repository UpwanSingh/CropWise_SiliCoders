import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { gateway, generateText, type LanguageModel } from "ai";

/**
 * Model routing, first one that works wins:
 *  1. Google Gemini with a free AI Studio key (GOOGLE_GENERATIVE_AI_API_KEY) — vision + chat, no card needed.
 *  2. Vercel AI Gateway (OIDC on Vercel, or AI_GATEWAY_API_KEY) — needs billing enabled on the team.
 *  3. Free keyless fallback (Pollinations) — text only, called from the farmer's phone (see browserAI.ts).
 */
export const TEXT_MODEL = process.env.CW_TEXT_MODEL || "google/gemini-3.7-flash";
export const VISION_MODEL = process.env.CW_VISION_MODEL || "google/gemini-3.7-flash";

// newest first; the free tier's model list changes, so we probe until one answers
const GEMINI_CANDIDATES = (process.env.CW_GOOGLE_MODEL || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .concat(["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash", "gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash-lite"]);

const googleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
const google = googleKey ? createGoogleGenerativeAI({ apiKey: googleKey }) : null;
const free = createOpenAICompatible({ name: "pollinations", baseURL: "https://text.pollinations.ai/openai" });

export type Provider = "google" | "gateway" | "free";
type Status = { provider: Provider; model?: string; at: number; reason?: string };
let probe: Status | null = null;

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 200);
const isRateLimit = (e: unknown) => /429|quota|rate|RESOURCE_EXHAUSTED/i.test(errMsg(e));

async function detect(): Promise<Status> {
  if (process.env.CW_AI === "free") return { provider: "free", at: Date.now(), reason: "forced-free" };
  const reasons: string[] = [];
  if (google) {
    for (const m of GEMINI_CANDIDATES) {
      try {
        await generateText({ model: google(m), prompt: "Reply OK", maxOutputTokens: 16, abortSignal: AbortSignal.timeout(8000), maxRetries: 0 });
        return { provider: "google", model: m, at: Date.now() };
      } catch (e) {
        // a rate-limited model exists and works with this key — use it rather than a weaker one
        if (isRateLimit(e)) return { provider: "google", model: m, at: Date.now(), reason: "rate-limited at probe" };
        reasons.push(`${m}: ${errMsg(e)}`);
      }
    }
  }
  try {
    await generateText({ model: gateway("google/gemini-3.5-flash-lite"), prompt: "Reply OK", maxOutputTokens: 8, abortSignal: AbortSignal.timeout(8000), maxRetries: 0 });
    return { provider: "gateway", at: Date.now() };
  } catch (e) {
    reasons.push(`gateway: ${errMsg(e)}`);
  }
  return { provider: "free", at: Date.now(), reason: reasons.join(" | ").slice(0, 600) };
}

export async function aiStatus(): Promise<Status> {
  const ttl = probe?.provider === "free" ? 10 * 60 * 1000 : 6 * 60 * 60 * 1000;
  if (probe && Date.now() - probe.at < ttl) return probe;
  probe = await detect();
  return probe;
}

/** kept for older callers: true when a vision-capable server model is available */
export async function gatewayStatus() {
  const s = await aiStatus();
  return { ok: s.provider !== "free", reason: s.reason };
}

export async function textModel(): Promise<{ model: LanguageModel; provider: Provider }> {
  const s = await aiStatus();
  if (s.provider === "google" && google) return { model: google(s.model!), provider: "google" };
  if (s.provider === "gateway") return { model: gateway(TEXT_MODEL), provider: "gateway" };
  return { model: free.chatModel("openai"), provider: "free" };
}

export async function visionModel(): Promise<LanguageModel | null> {
  const s = await aiStatus();
  if (s.provider === "google" && google) return google(s.model!);
  if (s.provider === "gateway") return gateway(VISION_MODEL);
  return null;
}

export { farmerInstructions, LANG_FULL } from "@/lib/prompt";
