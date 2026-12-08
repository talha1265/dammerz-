import { NextRequest, NextResponse } from "next/server";
import { whatsappService } from "@/lib/whatsapp";
import { generateGeminiJson } from "@/lib/gemini";
import { loadWorkspaceState, saveWorkspaceState } from "@/lib/db/workspace-store";
import { initialMockState } from "@/lib/data/mock-db";

interface OwnerWhatsAppIntent {
  action: "approve_all" | "approve_id" | "reject_id" | "query_summary" | "general_command";
  targetId?: number;
  replyText: string;
}

interface EmployeeWhatsAppIntent {
  entityType: "inventory_log" | "attendance" | "daily_progress" | "purchase_order" | "sales";
  summary: string;
  extractedDetails: Record<string, unknown>;
  confidence: number;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function twimlReply(message: string) {
  const xml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escapeXml(message)}</Message></Response>`;
  return new NextResponse(xml, {
    status: 200,
    headers: { "Content-Type": "text/xml" },
  });
}

// Meta WhatsApp Webhook Verification (GET)
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || "dammerz_secure_webhook_verify_token";

  if (mode === "subscribe" && token === verifyToken) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ status: "Twilio & Meta WhatsApp Webhook Ready" }, { status: 200 });
}

// Incoming WhatsApp Messages (Supports both Twilio form-urlencoded & Meta JSON)
export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let from = "";
    let text = "";
    let senderName = "WhatsApp User";
    let isTwilio = false;

    if (contentType.includes("application/x-www-form-urlencoded")) {
      isTwilio = true;
      const formData = await req.formData();
      from = String(formData.get("From") || "").replace(/^whatsapp:/i, "");
      text = String(formData.get("Body") || "").trim();
      senderName = String(formData.get("ProfileName") || "WhatsApp Staff");
    } else {
      const body = await req.json();
      const entry = body.entry?.[0];
      const change = entry?.changes?.[0]?.value;
      const message = change?.messages?.[0];
      if (message && message.type === "text") {
        from = message.from;
        text = message.text.body;
      }
    }

    if (!from || !text) {
      return isTwilio ? twimlReply("Dammerz CRM: Message received.") : NextResponse.json({ success: true, ignored: true });
    }

    const ownerNumber = (process.env.WHATSAPP_OWNER_NUMBER || "919811234567").replace(/\D/g, "");
    const cleanFrom = from.replace(/\D/g, "");
    const isOwner = Boolean(ownerNumber) && cleanFrom.endsWith(ownerNumber.slice(-10));

    console.log(`[WhatsApp Inbound (${isTwilio ? "Twilio" : "Meta"}) from ${from} (${isOwner ? "OWNER" : "EMPLOYEE"})]: "${text}"`);

    if (isOwner) {
      const state = (await loadWorkspaceState("default")) || initialMockState;
      const ownerIntent = await generateGeminiJson<OwnerWhatsAppIntent>(
        `Analyze this WhatsApp command from the Business Owner: "${text}".
Current Stats: Sales ₹${state.sales.reduce((a, s) => a + s.totalAmount, 0)}, Purchases ₹${state.purchases.reduce((a, p) => a + p.totalAmount, 0)}, Pending Approvals: ${state.approvalQueue.filter((q) => q.status === "pending").length}.
Classify action as one of: "approve_all", "approve_id", "reject_id", "query_summary", "general_command".
If approve_id or reject_id, extract numeric targetId. Provide a crisp executive replyText.`
      );

      let replyMessage = ownerIntent.replyText || "Command received by Dammerz CRM.";

      if (ownerIntent.action === "approve_id" && ownerIntent.targetId) {
        const updatedQueue = state.approvalQueue.map((q) =>
          q.id === ownerIntent.targetId ? { ...q, status: "approved" as const } : q
        );
        await saveWorkspaceState("default", { ...state, approvalQueue: updatedQueue });
        replyMessage = `✅ Request #${ownerIntent.targetId} APPROVED & synced to Dammerz CRM!`;
      } else if (ownerIntent.action === "reject_id" && ownerIntent.targetId) {
        const updatedQueue = state.approvalQueue.map((q) =>
          q.id === ownerIntent.targetId ? { ...q, status: "rejected" as const } : q
        );
        await saveWorkspaceState("default", { ...state, approvalQueue: updatedQueue });
        replyMessage = `❌ Request #${ownerIntent.targetId} DECLINED.`;
      } else if (ownerIntent.action === "approve_all") {
        const pendingCount = state.approvalQueue.filter((q) => q.status === "pending").length;
        const updatedQueue = state.approvalQueue.map((q) =>
          q.status === "pending" ? { ...q, status: "approved" as const } : q
        );
        await saveWorkspaceState("default", { ...state, approvalQueue: updatedQueue });
        replyMessage = `✅ Batch Approved: ${pendingCount} pending request(s) confirmed!`;
      }

      if (isTwilio) return twimlReply(replyMessage);
      return NextResponse.json({ success: true, sender: "owner", ownerIntent, replyMessage });
    } else {
      const employeeIntent = await generateGeminiJson<EmployeeWhatsAppIntent>(
        `Analyze this WhatsApp update from an Employee/Site Staff (${senderName}): "${text}".
Classify entityType as "inventory_log", "attendance", "daily_progress", "purchase_order", or "sales", extract structured details (item, quantity, totalAmount, staffName, dayOfMonth, attendanceStatus), and write a 1-line summary for Owner approval.`
      );

      const state = (await loadWorkspaceState("default")) || initialMockState;
      const queuedId = Math.floor(1000 + Math.random() * 9000);
      const loc = state.sites[0] || state.shops[0] || { id: 1, name: "Main Location" };

      const newQueueItem = {
        id: queuedId,
        entityType: employeeIntent.entityType || "daily_progress",
        siteId: loc.id,
        siteName: loc.name,
        submitterName: senderName,
        submitterRole: "WHATSAPP STAFF",
        rawAiInput: text,
        summary: employeeIntent.summary || text,
        details: employeeIntent.extractedDetails || {},
        aiConfidence: employeeIntent.confidence || 0.94,
        status: "pending" as const,
        timestamp: "Just now",
      };

      await saveWorkspaceState("default", {
        ...state,
        approvalQueue: [newQueueItem, ...state.approvalQueue],
      });

      await whatsappService.sendPendingApprovalNotification(
        queuedId,
        loc.name,
        senderName,
        newQueueItem.summary
      );

      const staffReply = `✅ *Dammerz CRM*: Aapka update AI ne note kar liya hai (#${queuedId}: ${newQueueItem.summary}). Owner ke approval ke liye bhej diya gaya hai.`;
      if (isTwilio) return twimlReply(staffReply);
      return NextResponse.json({ success: true, sender: "employee", employeeIntent, queuedId });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
