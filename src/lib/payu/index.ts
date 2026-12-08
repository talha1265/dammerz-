import crypto from "crypto";

export interface PayUOrderParams {
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone: string;
  surl: string;
  furl: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
}

export interface SubscriptionTier {
  id: string;
  name: string;
  tierKey: "tier1_2999" | "tier2_6999" | "tier3_9999";
  priceInr: number;
  period: string;
  description: string;
  badge?: string;
  features: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionTier[] = [
  {
    id: "plan_tier1",
    tierKey: "tier1_2999",
    name: "AI Core & Research",
    priceInr: 2999,
    period: "/month",
    description: "Ideal for small contractors & site owners getting started with AI automation.",
    features: [
      "Site-wise Sales & Purchases tracker",
      "Per-site & project inventory management",
      "Staff & daily wage worker attendance",
      "AI Chatbot for site managers with Owner confirmation",
      "WhatsApp summary alerts for owner",
      "AI Market Research Agent (Google Search powered)",
      "Standard PDF Daily Progress Reports",
    ],
  },
  {
    id: "plan_tier2",
    tierKey: "tier2_6999",
    name: "Growth + IndiaMART & AI Caller",
    priceInr: 6999,
    period: "/month",
    description: "For expanding builders & contractors wanting automated inbound/outbound lead flow.",
    badge: "Most Popular",
    features: [
      "Everything in AI Core (₹2,999)",
      "Direct IndiaMART Buyer Lead Integration",
      "Autonomous AI Calling Agent with voice pitches",
      "Two-way WhatsApp data sync & live voice updates",
      "Multi-site inventory inward/outward transfers",
      "Vendor quotation & tender bidding portal",
      "Subcontractor bill & advance deduction calculator",
      "Priority WhatsApp & phone support",
    ],
  },
  {
    id: "plan_tier3",
    tierKey: "tier3_9999",
    name: "Enterprise + AI Meta Ads Manager",
    priceInr: 9999,
    period: "/month",
    description: "The complete construction powerhouse with autonomous Instagram & Meta Ads engine.",
    badge: "Full Automation",
    features: [
      "Everything in Growth (₹6,999)",
      "Autonomous AI Meta Ads Manager (Instagram/FB)",
      "Upload video + prompt → AI generates copy & launches ad",
      "High-intent construction & developer audience targeting",
      "Unlimited Site Manager & Engineer logins",
      "Automated WhatsApp Voice & Text approval flows",
      "Automated Profit & Loss, GST reconciliation",
      "Dedicated account manager & 99.9% SLA",
    ],
  },
];

export class PayUService {
  private key: string;
  private salt: string;
  private isTest: boolean;

  constructor() {
    this.key = process.env.PAYU_MERCHANT_KEY || "TEST_KEY_DUMMY";
    this.salt = process.env.PAYU_MERCHANT_SALT || "TEST_SALT_DUMMY";
    this.isTest = process.env.PAYU_ENV !== "prod";
  }

  getPaymentUrl(): string {
    return this.isTest
      ? "https://test.payu.in/_payment"
      : "https://secure.payu.in/_payment";
  }

  /**
   * Generates the SHA-512 payment hash required by PayU
   * Formula: sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
   */
  generatePaymentHash(params: PayUOrderParams): string {
    const { txnid, amount, productinfo, firstname, email, udf1 = "", udf2 = "", udf3 = "" } = params;
    const hashString = `${this.key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|${udf1}|${udf2}|${udf3}|||||||${this.salt}`;
    return crypto.createHash("sha512").update(hashString).digest("hex");
  }

  /**
   * Verifies the response hash sent back from PayU callback
   * Formula: sha512(SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
   */
  verifyResponseHash(resParams: Record<string, string>): boolean {
    const {
      status,
      firstname,
      amount,
      txnid,
      productinfo,
      email,
      hash,
      udf1 = "",
      udf2 = "",
      udf3 = "",
    } = resParams;

    // Check optional reverse hash
    const reverseHashString = `${this.salt}|${status}|||||||||${udf3}|${udf2}|${udf1}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${this.key}`;
    const calculatedHash = crypto.createHash("sha512").update(reverseHashString).digest("hex");

    return calculatedHash.toLowerCase() === (hash || "").toLowerCase();
  }
}

export const payu = new PayUService();
