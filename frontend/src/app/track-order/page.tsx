"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Search, PackageCheck, Package } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { Order } from "@/types";

const STEPS = [
  { key: "Pending", label: "Pending" },
  { key: "Confirmed", label: "Confirmed" },
  { key: "Processing", label: "Processing" },
  { key: "Shipped", label: "Shipped" },
  { key: "OutForDelivery", label: "Out for Delivery" },
  { key: "Delivered", label: "Delivered" },
];

export default function TrackOrderPage() {
  const { showToast } = useStore();
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<Order>(
        `/api/orders/track/${encodeURIComponent(orderNumber.trim())}?email=${encodeURIComponent(email.trim())}`
      );
      setOrder(res);
    } catch (err) {
      setOrder(null);
      showToast(err instanceof Error ? err.message : "Order not found.", "error");
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = order ? STEPS.findIndex((s) => s.key === order.orderStatus) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">Order Lookup</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35]">Track Your Order</h1>
      </div>

      <form onSubmit={handleTrack} className="bg-white rounded-3xl p-4 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            placeholder="Order Number (e.g. MAA-20261211-...)"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
          />
          <input
            type="email"
            required
            placeholder="Order Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white py-3.5 text-sm font-semibold"
        >
          <Search className="w-4 h-4" />
          {loading ? "Checking..." : "Track Order"}
        </button>
      </form>

      {order && (
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-[#A8B49A]/35 botanical-shadow space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <PackageCheck className="w-6 h-6 text-[#B28A42] shrink-0" />
              <div className="min-w-0">
                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#344B35] break-all">{order.orderNumber}</h2>
                <p className="text-xs text-[#66734B]">{new Date(order.createdAt).toLocaleString()}</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#F3EBDD] text-xs font-semibold text-[#344B35]">
              {order.orderStatus === "OutForDelivery" ? "Out for Delivery" : order.orderStatus}
            </span>
          </div>

          {stepIndex >= 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {STEPS.map((s, idx) => (
                <div
                  key={s.key}
                  className={`rounded-xl px-2 py-2 text-center text-[11px] font-medium border ${
                    stepIndex >= idx
                      ? "bg-[#344B35] text-[#F8F4E9] border-[#344B35]"
                      : "bg-[#F8F4E9] text-[#66734B] border-[#A8B49A]/30"
                  }`}
                >
                  {s.label}
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-[#F8F4E9] p-4 rounded-2xl">
            <div><p className="text-[#66734B]">Payment</p><p className="font-semibold">{order.paymentStatus}</p></div>
            <div><p className="text-[#66734B]">Total</p><p className="font-semibold">₹{order.totalAmount.toFixed(2)}</p></div>
            <div><p className="text-[#66734B]">Carrier</p><p className="font-semibold">{order.shippingCarrier || "Not assigned"}</p></div>
            <div><p className="text-[#66734B]">Tracking ID</p><p className="font-semibold">{order.trackingNumber || "Pending"}</p></div>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-serif text-lg font-semibold text-[#344B35]">Items</p>
            {order.items.map((it) => (
              <div key={it.id} className="flex justify-between text-xs border-b border-[#A8B49A]/20 pb-2">
                <span className="flex items-center gap-1.5 text-[#344B35]">
                  <Package className="w-3.5 h-3.5 text-[#B28A42]" />
                  {it.productName} ({it.variantName}) × {it.quantity}
                </span>
                <span className="font-semibold">₹{it.totalPrice.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <Link
            href={`/orders/${order.id}?orderNumber=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`}
            className="inline-block text-xs font-semibold text-[#B28A42] hover:underline"
          >
            View Full Receipt &amp; Invoice →
          </Link>
        </div>
      )}
    </div>
  );
}
