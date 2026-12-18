import { NextResponse } from "next/server";
import { getQuotes } from "@/lib/market/provider";
import { isAllowedSymbol } from "@/lib/market/symbols";

export const dynamic = "force-dynamic";

/** GET /api/quotes?symbols=9403.SR,USD/SAR — allowlisted symbols only; read-only market data. */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("symbols") ?? "";
  const symbols = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const rejected = symbols.filter((s) => !isAllowedSymbol(s));
  const body = await getQuotes(
    symbols.filter(isAllowedSymbol),
    process.env.TWELVE_DATA_API_KEY || undefined,
  );
  return NextResponse.json({ ...body, rejected }, { headers: { "Cache-Control": "no-store" } });
}
