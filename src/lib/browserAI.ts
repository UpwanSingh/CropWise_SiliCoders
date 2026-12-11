"use client";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage,
} from "ai";
import { farmerInstructions } from "./prompt";

/**
 * When the Vercel AI Gateway is not enabled, chat runs on a free keyless model called
 * directly from the farmer's phone. The free tier is rate-limited per IP address, so calling
 * it from each phone (not from shared server IPs) gives every farmer their own quota.
 */
let mode: Promise<"gateway" | "free"> | null = null;
export function aiMode() {
  mode ??= fetch("/api/ai-status")
    .then((r) => r.json())
    .then((j) => (j.provider === "gateway" ? "gateway" : "free") as "gateway" | "free")
    .catch(() => "free" as const);
  return mode;
}

const free = createOpenAICompatible({ name: "pollinations", baseURL: "https://text.pollinations.ai/openai" });

export const chatFetch: typeof fetch = async (input, init) => {
  if ((await aiMode()) === "gateway") return fetch(input, init);
  const body = JSON.parse(String(init?.body ?? "{}")) as { messages: UIMessage[]; lang?: string; context?: string };
  const messages = (body.messages || []).slice(-12).map((m) => ({ ...m, parts: m.parts.filter((p) => p.type === "text") }));
  const result = streamText({
    model: free.chatModel("openai"),
    instructions: farmerInstructions(body.lang || "en", body.context || ""),
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 900,
    abortSignal: init?.signal ?? undefined,
    maxRetries: 1,
  });
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
};
