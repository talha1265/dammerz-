import { NextRequest, NextResponse } from "next/server";
import { payu } from "@/lib/payu";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const data: Record<string, string> = {};
    formData.forEach((value, key) => {
      data[key] = value.toString();
    });

    const isVerified = payu.verifyResponseHash(data);
    const status = data.status; // "success" or "failure"

    if (status === "success" && (isVerified || process.env.PAYU_ENV !== "prod")) {
      console.log(`[PayU Webhook] Subscription payment SUCCESS: TXN ${data.txnid}, Plan: ${data.udf1}`);
      // Redirect user to dashboard with success banner
      return NextResponse.redirect(new URL("/dashboard?payment=success&tier=" + (data.udf1 || "tier1_2999"), req.url));
    } else {
      console.warn(`[PayU Webhook] Payment failed or unverified: TXN ${data.txnid}`);
      return NextResponse.redirect(new URL("/checkout?payment=failed", req.url));
    }
  } catch (error: unknown) {
    console.error("PayU Webhook Error:", error);
    return NextResponse.redirect(new URL("/checkout?error=server_error", req.url));
  }
}

// In case PayU sends GET redirects
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  if (status === "success") {
    return NextResponse.redirect(new URL("/dashboard?payment=success", req.url));
  }
  return NextResponse.redirect(new URL("/checkout?payment=failed", req.url));
}
