import { NextResponse, type NextRequest } from "next/server";
import { mandiReport } from "@/lib/mandi";

/** Backup route — the app normally calls data.gov.in from the phone (it blocks cloud IPs). */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const commodity = (q.get("commodity") || "").slice(0, 60);
  if (!commodity) return NextResponse.json({ error: "commodity required" }, { status: 400 });
  try {
    const data = await mandiReport({
      commodity,
      state: (q.get("state") || "").slice(0, 60),
      district: (q.get("district") || "").slice(0, 60),
      lat: Number(q.get("lat")),
      lon: Number(q.get("lon")),
    });
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Mandi prices are not available right now" }, { status: 502 });
  }
}
