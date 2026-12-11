import React from "react";
import Link from "next/link";

const POLICY_CONTENT: Record<string, { title: string; body: string[] }> = {
  "privacy-policy": {
    title: "Privacy Policy",
    body: [
      "MAATIRO respects your privacy and collects only the information necessary to process orders, respond to enquiries, and manage your customer account.",
      "Payment card and UPI credentials are processed directly by Razorpay and are never stored on MAATIRO servers.",
      "For privacy requests, please reach out via our Contact page.",
    ],
  },
  "terms-and-conditions": {
    title: "Terms & Conditions",
    body: [
      "By accessing and placing orders on the MAATIRO website, you agree to provide accurate delivery and contact details.",
      "Product pricing, pack sizes, and availability are managed by MAATIRO and may be updated without prior notice.",
    ],
  },
  "shipping-policy": {
    title: "Shipping Policy",
    body: [
      "Shipping charges and free-shipping thresholds are configured by the store administrator and displayed transparently at checkout prior to payment.",
      "Once an order is confirmed and dispatched, tracking details are updated in your My Account dashboard and Order Tracking page.",
    ],
  },
  "return-refund-policy": {
    title: "Return & Refund Policy",
    body: [
      "For damaged or incorrect deliveries, please contact MAATIRO support with your order reference number and photographs via WhatsApp or our Contact page.",
      "Approved refunds for verified Razorpay transactions are processed back to the original payment method.",
    ],
  },
};

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = POLICY_CONTENT[slug] || {
    title: "Store Policy",
    body: ["Policy details are maintained by MAATIRO."],
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20 space-y-6">
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#A8B49A]/35 botanical-shadow space-y-5">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35]">{policy.title}</h1>
        <div className="space-y-4 text-sm sm:text-base text-[#66734B] leading-relaxed">
          {policy.body.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
        <Link href="/shop" className="inline-block text-sm font-semibold text-[#B28A42] hover:underline pt-2">
          ← Return to Shop
        </Link>
      </div>
    </div>
  );
}
