import {
  convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage,
} from "ai";
import { farmerInstructions, textModel } from "@/lib/server/ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json()) as { messages: UIMessage[]; lang?: string; context?: string };
  const messages = (body.messages || []).slice(-16);
  const lang = (body.lang || "en").slice(0, 5);
  const context = (body.context || "").slice(0, 3000);

  // the free fallback model is text-only: drop image parts for it
  const { model, provider } = await textModel();
  const cleaned =
    provider === "free"
      ? messages.map((m) => ({ ...m, parts: m.parts.filter((p) => p.type === "text") }))
      : messages;

  const result = streamText({
    model,
    instructions: farmerInstructions(lang, context),
    messages: await convertToModelMessages(cleaned),
    maxOutputTokens: 900,
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
    headers: { "x-cw-provider": provider },
  });
}
