import { gatewayStatus } from "@/lib/server/ai";

export async function GET() {
  const s = await gatewayStatus();
  return Response.json({ vision: s.ok, chat: true, provider: s.ok ? "gateway" : "free" });
}
