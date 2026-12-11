import { convertToModelMessages, generateText, type UIMessage } from "ai";
import { AIBusyError, farmerInstructions, runAI } from "@/lib/server/ai";

export const maxDuration = 90;

/**
 * Answers are short, so we generate the whole reply (trying models until one has quota) and send it as a
 * small SSE stream the phone already understands. 503 "ai_busy" tells the phone to use its free fallback.
 */
export async function POST(req: Request) {
  const body = (await req.json()) as { messages: UIMessage[]; lang?: string; context?: string };
  const messages = (body.messages || []).slice(-16).map((m) => ({ ...m, parts: m.parts.filter((p) => p.type === "text") }));
  const lang = (body.lang || "en").slice(0, 5);
  const context = (body.context || "").slice(0, 3000);
  const modelMessages = await convertToModelMessages(messages);

  try {
    const { text } = await runAI("chat", (model) =>
      generateText({ model, instructions: farmerInstructions(lang, context), messages: modelMessages, maxOutputTokens: 900, maxRetries: 0, abortSignal: AbortSignal.timeout(25000) }),
    );
    const sse = [
      { type: "start" }, { type: "text-start", id: "0" }, { type: "text-delta", id: "0", delta: text },
      { type: "text-end", id: "0" }, { type: "finish" },
    ].map((x) => `data: ${JSON.stringify(x)}\n\n`).join("") + "data: [DONE]\n\n";
    return new Response(sse, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" } });
  } catch (e) {
    const busy = e instanceof AIBusyError;
    console.error("chat failed", busy ? "busy" : "", String(e).slice(0, 300));
    return Response.json({ error: busy ? "ai_busy" : "chat_failed" }, { status: 503 });
  }
}
