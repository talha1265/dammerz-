import { NextRequest, NextResponse } from "next/server";
import { payu, SUBSCRIPTION_PLANS } from "@/lib/payu";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { planTierKey, name, email, phone } = body;

    const plan = SUBSCRIPTION_PLANS.find((p) => p.tierKey === planTierKey) || SUBSCRIPTION_PLANS[0];
    const txnid = "TXN_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    const amount = plan.priceInr.toFixed(2);
    const productinfo = plan.name;
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    const params = {
      txnid,
      amount,
      productinfo,
      firstname: name || "Customer",
      email: email || "customer@example.com",
      phone: phone || "9876543210",
      surl: `${baseUrl}/api/payu/webhook?status=success`,
      furl: `${baseUrl}/api/payu/webhook?status=failure`,
      udf1: plan.tierKey,
    };

    const hash = payu.generatePaymentHash(params);
    const paymentUrl = payu.getPaymentUrl();

    return NextResponse.json({
      success: true,
      paymentUrl,
      params: {
        ...params,
        key: process.env.PAYU_MERCHANT_KEY || "TEST_KEY_DUMMY",
        hash,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
