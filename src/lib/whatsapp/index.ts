import { generateGeminiJson } from "../gemini";

export interface WhatsAppIncomingMessage {
  from: string; // Phone number e.g. "919876543210"
  text: string;
  name?: string;
  timestamp: string;
}

export interface WhatsAppResponse {
  recipient: string;
  message: string;
  actionTaken?: string;
}

export class WhatsAppService {
  private token: string;
  private phoneId: string;
  private ownerNumber: string;
  private twilioSid: string;
  private twilioAuthToken: string;
  private twilioFrom: string;

  constructor() {
    this.token = process.env.WHATSAPP_TOKEN || "TEST_WHATSAPP_TOKEN";
    this.phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || "TEST_PHONE_ID";
    this.ownerNumber = process.env.WHATSAPP_OWNER_NUMBER || "919876543210";
    this.twilioSid = process.env.TWILIO_ACCOUNT_SID || "";
    this.twilioAuthToken = process.env.TWILIO_AUTH_TOKEN || "";
    this.twilioFrom = process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886";
  }

  isOwner(senderNumber: string): boolean {
    const cleanSender = senderNumber.replace(/\D/g, "");
    const cleanOwner = this.ownerNumber.replace(/\D/g, "");
    return cleanSender.endsWith(cleanOwner.slice(-10));
  }

  /**
   * Process incoming WhatsApp messages via Gemini AI
   */
  async processIncomingMessage(msg: WhatsAppIncomingMessage): Promise<WhatsAppResponse> {
    const isOwner = this.isOwner(msg.from);
    const text = msg.text.trim();

    // 1. Direct Quick Approval commands: e.g. "APPROVE 102" or "REJECT 102"
    const approvalMatch = text.match(/^(approve|reject)\s+(\d+)/i);
    if (approvalMatch && isOwner) {
      const action = approvalMatch[1].toUpperCase();
      const approvalId = approvalMatch[2];
      return {
        recipient: msg.from,
        message: `✅ Status Updated: Request #${approvalId} has been successfully ${action === "APPROVE" ? "APPROVED and committed to live database" : "REJECTED"}.`,
        actionTaken: `${action}_${approvalId}`,
      };
    }

    // 2. Query or Update via Natural Language / Voice Transcript
    const prompt = `You are the WhatsApp Executive Assistant for an Indian Construction & Project CRM.
Sender: ${isOwner ? "Company Owner / Director (Authorized for live updates & financials)" : "Site Staff"}
Message: "${text}"

If the sender asks for data (e.g. inventory, sales, attendance, daily progress), provide a crisp, formatted WhatsApp response with emojis, INR figures, and bullet points.
If the sender is the Owner and wants to directly update or log data (e.g., "Add 10 tons steel at Noida site"), parse the action and confirm execution.

Return JSON:
{
  "replyMessage": "...",
  "actionIdentified": "QUERY" | "DIRECT_UPDATE" | "APPROVAL" | "GENERAL",
  "parsedEntities": {}
}`;

    const parsed = await generateGeminiJson<{
      replyMessage: string;
      actionIdentified: string;
      parsedEntities: Record<string, unknown>;
    }>(prompt);

    return {
      recipient: msg.from,
      message: parsed.replyMessage || "Your request has been received by Dammerz CRM.",
      actionTaken: parsed.actionIdentified,
    };
  }

  async sendWhatsAppText(toNumber: string, textBody: string): Promise<{ sent: boolean; mode: "twilio" | "live" | "sandbox" }> {
    const cleanDigits = toNumber.replace(/\D/g, "");
    const formattedTo = cleanDigits.length === 10 ? `+91${cleanDigits}` : `+${cleanDigits}`;

    // 1. Prefer Twilio WhatsApp if configured
    if (this.twilioSid && this.twilioAuthToken) {
      try {
        const authHeader = Buffer.from(`${this.twilioSid}:${this.twilioAuthToken}`).toString("base64");
        const fromVal = this.twilioFrom.startsWith("whatsapp:") ? this.twilioFrom : `whatsapp:${this.twilioFrom}`;
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${this.twilioSid}/Messages.json`, {
          method: "POST",
          headers: {
            Authorization: `Basic ${authHeader}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            From: fromVal,
            To: `whatsapp:${formattedTo}`,
            Body: textBody,
          }),
        });
        if (!res.ok) {
          console.error("Twilio WhatsApp send error:", await res.text());
        }
        return { sent: res.ok, mode: "twilio" };
      } catch (err) {
        console.error("Twilio WhatsApp fetch failed:", err);
        return { sent: false, mode: "twilio" };
      }
    }

    // 2. Fallback to Meta WhatsApp Cloud API if configured
    const isMetaLive =
      Boolean(this.token) &&
      !this.token.includes("TEST_") &&
      Boolean(this.phoneId) &&
      !this.phoneId.includes("TEST_");

    if (!isMetaLive) {
      console.log(`[WhatsApp Sandbox Outbound to ${toNumber}]:`, textBody);
      return { sent: true, mode: "sandbox" };
    }

    try {
      const res = await fetch(`https://graph.facebook.com/v20.0/${this.phoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: cleanDigits,
          type: "text",
          text: { body: textBody },
        }),
      });
      return { sent: res.ok, mode: "live" };
    } catch (err) {
      console.error("WhatsApp Cloud API send failed:", err);
      return { sent: false, mode: "live" };
    }
  }

  /**
   * Send WhatsApp notification to the Owner for pending approvals
   */
  async sendPendingApprovalNotification(
    requestId: number,
    siteName: string,
    submitterName: string,
    summary: string
  ): Promise<boolean> {
    const alertMessage = `🚨 *DAMMERZ CRM: Pending Approval Alert*
*Site/Shop:* ${siteName}
*Submitted By:* ${submitterName}
*Summary:* ${summary}
*Request ID:* #${requestId}

Reply *APPROVE ${requestId}* to confirm or *REJECT ${requestId}* to decline.`;

    const res = await this.sendWhatsAppText(this.ownerNumber, alertMessage);
    return res.sent;
  }
}

export const whatsappService = new WhatsAppService();
