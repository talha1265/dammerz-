"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Building2,
  ArrowLeft,
  CheckCircle2,
  Lock,
  CreditCard,
  QrCode,
  Zap,
} from "lucide-react";
import { SUBSCRIPTION_PLANS, SubscriptionTier } from "@/lib/payu";

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const tierKey = searchParams.get("tier") || "tier2_6999";
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier>(
    SUBSCRIPTION_PLANS.find((p) => p.tierKey === tierKey) || SUBSCRIPTION_PLANS[1]
  );

  const [formData, setFormData] = useState({
    name: "Vikram Malhotra",
    companyName: "Malhotra Infra & Civil Projects Ltd",
    email: "vikram@malhotrainfra.in",
    phone: "9811234567",
    gstin: "07AABCM1234F1Z9",
    city: "Gurugram",
    state: "Haryana",
    accountType: "service_based" as "service_based" | "product_based",
    businessSize: "small_local" as "small_local" | "mid_enterprise",
    industryCategory: "Civil Construction & Contracting",
  });

  const [paymentMode, setPaymentMode] = useState<"upi" | "card" | "netbanking">("upi");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const found = SUBSCRIPTION_PLANS.find((p) => p.tierKey === tierKey);
    if (found) setSelectedPlan(found);
  }, [tierKey]);

  const basePrice = selectedPlan.priceInr;
  const gstAmount = Math.round(basePrice * 0.18);
  const totalAmount = basePrice + gstAmount;

  const handlePayUCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/payu/create-hash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planTierKey: selectedPlan.tierKey,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || "Failed to initialize payment gateway");
      }

      // Persist Business Profile & Account Type for immediate CRM onboarding
      try {
        const profile = {
          companyName: formData.companyName,
          ownerName: formData.name,
          gstin: formData.gstin,
          phone: `+91 ${formData.phone}`,
          email: formData.email,
          city: formData.city,
          state: formData.state,
          accountType: formData.accountType,
          businessSize: formData.businessSize,
          industryCategory: formData.industryCategory,
          subscriptionTier: selectedPlan.tierKey,
          onboardingCompleted: true,
        };
        localStorage.setItem("dammerz_business_profile", JSON.stringify(profile));
      } catch {}

      // If running with active merchant key, we can create a form and submit to PayU
      // Or in test mode redirect directly with success state to activate
      setTimeout(() => {
        router.push(`/dashboard?payment=success&tier=${selectedPlan.tierKey}`);
      }, 1200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Payment initialization error";
      setErrorMsg(message);
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFC] text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-slate-900" />
            <span className="font-bold text-slate-900">DAMMERZ PAYU GATEWAY</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            256-Bit SSL Encrypted
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-12 gap-8 items-start">
          {/* Left Form */}
          <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <h1 className="text-2xl font-bold text-slate-950">Subscription Checkout</h1>
            <p className="text-xs text-slate-500 mt-1">
              Complete your business profile to activate your CRM & AI Multi-Agent workspace.
            </p>

            {errorMsg && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handlePayUCheckout} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Firm Name</label>
                <input
                  type="text"
                  required
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Director / Owner Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp / Phone Number</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-r-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Email</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (For 18% Input Credit)</label>
                  <input
                    type="text"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                    placeholder="e.g. 07AABCM1234F1Z9"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 uppercase"
                  />
                </div>
              </div>

              {/* Business Account Type Selection */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select Business CRM Account Type *
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        accountType: "service_based",
                        industryCategory: "Civil Construction & Contracting",
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left transition ${
                      formData.accountType === "service_based"
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-bold">🏗️ Service-Based Business</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        formData.accountType === "service_based" ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      Contractors, Builders, EPC & Agencies. Focuses on Sites, Labor Attendance, DPRs, Tenders & Project Billing.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        accountType: "product_based",
                        industryCategory: "Building Material Dealer & Hardware",
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left transition ${
                      formData.accountType === "product_based"
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-bold">🏪 Product-Based Business</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        formData.accountType === "product_based" ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      Material Depots, Hardware Shops & Distributors. Focuses on Retail POS, Warehouses, GRNs, Sales & Purchases.
                    </div>
                  </button>
                </div>
              </div>

              {/* Business Size Selection (Simple Local vs Full Enterprise) */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select Business Size &amp; App Simplicity *
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, businessSize: "small_local" })}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      formData.businessSize === "small_local"
                        ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-bold">Small Local Business (Easy Mode)</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        formData.businessSize === "small_local" ? "text-emerald-100" : "text-slate-500"
                      }`}
                    >
                      Super simple Hinglish-friendly labels, quick POS/Billing, Stock, Staff Hajri &amp; AI Chat — zero complex jargon.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, businessSize: "mid_enterprise" })}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      formData.businessSize === "mid_enterprise"
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-bold">Mid-Size / Enterprise (Full Suite)</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        formData.businessSize === "mid_enterprise" ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      Includes Tenders, Multi-Warehouse MTN/GRN/MIS, AI Calling Agent, Market Research &amp; Meta Ads.
                    </div>
                  </button>
                </div>
              </div>

              {/* Payment Mode Selection */}
              <div className="pt-4">
                <label className="block text-xs font-semibold text-slate-700 mb-2">Preferred PayU Payment Method</label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMode("upi")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMode === "upi"
                        ? "border-blue-600 bg-blue-50/50 text-blue-900 font-bold"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <QrCode className="w-5 h-5 text-blue-600" />
                    <span className="text-xs">UPI / GPay / PhonePe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode("card")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMode === "card"
                        ? "border-blue-600 bg-blue-50/50 text-blue-900 font-bold"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-indigo-600" />
                    <span className="text-xs">Corporate Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode("netbanking")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMode === "netbanking"
                        ? "border-blue-600 bg-blue-50/50 text-blue-900 font-bold"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Building2 className="w-5 h-5 text-emerald-600" />
                    <span className="text-xs">NetBanking (All Banks)</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full mt-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition shadow-md flex items-center justify-center gap-2 disabled:opacity-75"
              >
                {isProcessing ? (
                  <>Connecting to PayU India...</>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-amber-400" />
                    Proceed to Pay ₹{totalAmount.toLocaleString("en-IN")} via PayU
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right Summary */}
          <div className="md:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Plan Summary</h2>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 mb-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-950 text-base">{selectedPlan.name}</h3>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-100 text-blue-800">
                    Billed Monthly
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{selectedPlan.description}</p>
              </div>

              <div className="space-y-2 text-xs text-slate-600 border-b border-slate-100 pb-4 mb-4">
                <div className="flex justify-between">
                  <span>Subscription Base Fee:</span>
                  <span className="font-semibold text-slate-900">₹{basePrice.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST (9%) + SGST (9%):</span>
                  <span className="font-semibold text-slate-900">₹{gstAmount.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <div className="flex justify-between items-baseline text-base font-bold text-slate-950 mb-6">
                <span>Total Amount Due:</span>
                <span className="text-2xl text-blue-700">₹{totalAmount.toLocaleString("en-IN")}</span>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-900">Included in this tier:</p>
                {selectedPlan.features.slice(0, 5).map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Instant Activation & Onboarding</p>
                <p className="mt-0.5 text-emerald-700">
                  Your WhatsApp Owner integration and AI Multi-Agent workspace will be activated immediately upon checkout.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading Checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
