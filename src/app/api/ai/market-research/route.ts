import { NextRequest, NextResponse } from "next/server";
import { runMarketResearchAgent } from "@/lib/agents/market-research";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { keyword, city, includeIndiaMart } = body;

    const dossier = await runMarketResearchAgent(
      keyword || "High Rise Civil Construction & TMT Rebars",
      city || "Delhi NCR",
      Boolean(includeIndiaMart)
    );

    return NextResponse.json({
      success: true,
      dossier,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
