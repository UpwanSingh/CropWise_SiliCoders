import { generateText, Output } from "ai";
import { z } from "zod";
import { problemsFor } from "@/lib/diseases";
import { BANNED, isBanned } from "@/lib/pesticides";
import { AIBusyError, hasServerAI, LANG_FULL, runAI } from "@/lib/server/ai";

export const maxDuration = 120;

const schema = z.object({
  isPlant: z.boolean().describe("false if the photo is not a crop plant / leaf / fruit"),
  photoProblem: z.string().nullable().describe("If the photo is too blurry, dark or far away, say what to fix; else null"),
  cropSeen: z.string().describe("crop visible in the photo, in the reply language"),
  healthy: z.boolean(),
  diagnoses: z.array(z.object({
    name: z.string().describe("disease, pest or deficiency name in the reply language"),
    kbId: z.string().nullable().describe("matching id from the known-problems list, or null"),
    kind: z.enum(["fungus", "bacteria", "virus", "insect", "nutrient", "water", "other"]),
    confidence: z.number().min(0).max(1),
    evidence: z.string().describe("what in the photo points to this, one sentence"),
  })).max(3),
  severity: z.enum(["none", "low", "medium", "high"]),
  doNow: z.array(z.string()).max(4).describe("immediate practical steps, organic/cultural first"),
  chemical: z.array(z.object({ product: z.string().describe("generic molecule + formulation"), dose: z.string() })).max(2),
  prevent: z.array(z.string()).max(3),
  seeExpert: z.boolean().describe("true if confidence is low or damage is severe"),
});

export async function POST(req: Request) {
  const { image, cropId, lang = "en", notes = "" } = (await req.json()) as {
    image?: string; cropId?: string; lang?: string; notes?: string;
  };
  if (!image || !image.startsWith("data:image/")) return Response.json({ error: "image required" }, { status: 400 });
  if (image.length > 3_500_000) return Response.json({ error: "image too large" }, { status: 413 });

  if (!(await hasServerAI())) return Response.json({ error: "vision_unavailable" }, { status: 503 });

  const known = cropId ? problemsFor(cropId).map((p) => `${p.id}: ${p.name}`).join("\n") : "";
  try {
    const { output } = await runAI("vision", (model) => generateText({
      model, maxRetries: 0, abortSignal: AbortSignal.timeout(40000),
      output: Output.object({ schema }),
      instructions: `You are an expert plant pathologist and entomologist helping Indian smallholder farmers.
Look carefully at the photo and diagnose crop health. Be honest about uncertainty: confidence below 0.6 means you are unsure.
Write every text field in ${LANG_FULL[lang] || "English"} using simple village words. Treatments: IPM order, generic molecule names with label dose per litre, never brands.
Never recommend these banned pesticides: ${BANNED.join(", ")}.
${known ? `Known problems for this crop (use the id in kbId when it matches):\n${known}` : ""}`,
      messages: [{
        role: "user",
        content: [
          { type: "text", text: `Crop selected by farmer: ${cropId || "not given"}. Farmer's note: ${String(notes).slice(0, 300) || "none"}.` },
          { type: "file", mediaType: "image", data: image.split(",")[1] },
        ],
      }],
    }));
    // hard guardrail: strip any banned chemical the model might still suggest
    const safe = { ...output, chemical: output.chemical.filter((c) => isBanned(c.product).length === 0) };
    return Response.json(safe);
  } catch (e) {
    const busy = e instanceof AIBusyError || /429|quota|RESOURCE_EXHAUSTED/i.test(String(e));
    return Response.json({ error: busy ? "busy" : "diagnosis_failed", detail: String(e).slice(0, 200) }, { status: busy ? 429 : 502 });
  }
}
