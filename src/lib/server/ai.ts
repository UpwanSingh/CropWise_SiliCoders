import "server-only";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { gateway, generateText, type LanguageModel } from "ai";

/**
 * Model routing:
 *  1. Vercel AI Gateway (OIDC on Vercel, or AI_GATEWAY_API_KEY) — vision + best quality.
 *  2. Free keyless fallback (Pollinations, OpenAI-compatible) — text only — so chat keeps
 *     working when the gateway is not set up (e.g. no billing on the Vercel team).
 */
export const TEXT_MODEL = process.env.CW_TEXT_MODEL || "google/gemini-3.7-flash";
export const VISION_MODEL = process.env.CW_VISION_MODEL || "google/gemini-3.7-flash";

const free = createOpenAICompatible({ name: "pollinations", baseURL: "https://text.pollinations.ai/openai" });

let probe: { ok: boolean; at: number; reason?: string } | null = null;

export async function gatewayStatus(): Promise<{ ok: boolean; reason?: string }> {
  if (process.env.CW_AI === "free") return { ok: false, reason: "forced-free" };
  if (probe && Date.now() - probe.at < 10 * 60 * 1000) return probe;
  try {
    await generateText({ model: gateway("google/gemini-3.5-flash-lite"), prompt: "Reply OK", maxOutputTokens: 8 });
    probe = { ok: true, at: Date.now() };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    probe = { ok: false, at: Date.now(), reason: msg.slice(0, 200) };
  }
  return probe;
}

export async function textModel(): Promise<{ model: LanguageModel; provider: "gateway" | "free" }> {
  const s = await gatewayStatus();
  return s.ok ? { model: gateway(TEXT_MODEL), provider: "gateway" } : { model: free.chatModel("openai"), provider: "free" };
}

export { farmerInstructions, LANG_FULL } from "@/lib/prompt";
