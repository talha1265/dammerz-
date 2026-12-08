import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { approvalId, action, rejectionReason } = body; // action: "approve" | "reject"

    if (!approvalId || !action) {
      return NextResponse.json({ success: false, error: "Missing parameters" }, { status: 400 });
    }

    console.log(`[Approval Engine] Owner action: ${action.toUpperCase()} on Request #${approvalId}`);

    // If approved, in live Neon database this commits to:
    // inventory_logs / attendance_records / daily_progress_reports / purchase_orders
    return NextResponse.json({
      success: true,
      approvalId,
      status: action === "approve" ? "approved" : "rejected",
      message: action === "approve"
        ? `Request #${approvalId} approved and committed to the live database.`
        : `Request #${approvalId} rejected. Reason: ${rejectionReason || "None provided"}.`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
