import { generateText, Output } from "ai";
import { z } from "zod";
import { AIBusyError, hasServerAI, runAI } from "@/lib/server/ai";

export const maxDuration = 120;

const num = z.number().nullable();
const schema = z.object({
  isSoilCard: z.boolean().describe("true if this is a Soil Health Card or soil test report"),
  n: num.describe("Available Nitrogen (N) in kg/ha"),
  p: num.describe("Available Phosphorus (P) in kg/ha"),
  k: num.describe("Available Potassium (K) in kg/ha"),
  ph: num.describe("pH"),
  oc: num.describe("Organic Carbon (OC) in %"),
  ec: num.describe("Electrical Conductivity (EC) in dS/m"),
  notes: z.string().nullable().describe("anything unclear, e.g. unreadable value or unusual unit"),
});

export async function POST(req: Request) {
  const { image } = (await req.json()) as { image?: string };
  if (!image?.startsWith("data:image/")) return Response.json({ error: "image required" }, { status: 400 });
  if (image.length > 3_500_000) return Response.json({ error: "image too large" }, { status: 413 });
  if (!(await hasServerAI())) return Response.json({ error: "vision_unavailable" }, { status: 503 });
  try {
    const { output } = await runAI("vision", (model) => generateText({
      model, maxRetries: 0, abortSignal: AbortSignal.timeout(40000),
      output: Output.object({ schema }),
      instructions: `Read an Indian Soil Health Card (any language) or soil test report. Extract the farmer's soil test VALUES (not the
rating words, not the recommended doses). Convert to these units: N, P, K in kg/ha (if given in ppm multiply by 2.24;
if P is reported as P2O5 keep the number as printed and mention it in notes), OC in %, EC in dS/m. Use null for anything
not printed or not readable. Never guess numbers.`,
      messages: [{ role: "user", content: [
        { type: "text", text: "Extract the soil test values from this card." },
        { type: "file", mediaType: "image", data: image.split(",")[1] },
      ] }],
    }));
    return Response.json(output);
  } catch (e) {
    const busy = e instanceof AIBusyError || /429|quota|RESOURCE_EXHAUSTED/i.test(String(e));
    return Response.json({ error: busy ? "busy" : "read_failed" }, { status: busy ? 429 : 502 });
  }
}
