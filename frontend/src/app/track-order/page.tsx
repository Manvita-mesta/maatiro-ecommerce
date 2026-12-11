"use client";

import React, { useState } from "react";
import { Search, PackageCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { Order } from "@/types";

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

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">Order Lookup</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35]">Track Your Order</h1>
      </div>

      <form onSubmit={handleTrack} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            placeholder="Order Number (e.g. MAA-20261210-...)"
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
        <div className="bg-white rounded-3xl p-6 border border-[#A8B49A]/35 botanical-shadow space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PackageCheck className="w-6 h-6 text-[#B28A42]" />
              <h2 className="font-serif text-2xl font-semibold text-[#344B35]">{order.orderNumber}</h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#F3EBDD] text-xs font-semibold text-[#344B35]">
              {order.orderStatus}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs bg-[#F8F4E9] p-4 rounded-2xl">
            <div><p className="text-[#66734B]">Payment</p><p className="font-semibold">{order.paymentStatus}</p></div>
            <div><p className="text-[#66734B]">Carrier</p><p className="font-semibold">{order.shippingCarrier || "Not assigned"}</p></div>
            <div><p className="text-[#66734B]">Tracking ID</p><p className="font-semibold">{order.trackingNumber || "Pending"}</p></div>
          </div>
        </div>
      )}
    </div>
  );
}
