import { aiStatus } from "@/lib/server/ai";

export async function GET() {
  const s = await aiStatus();
  return Response.json({ vision: s.provider !== "free", chat: true, provider: s.provider, models: s.models ?? null });
}
