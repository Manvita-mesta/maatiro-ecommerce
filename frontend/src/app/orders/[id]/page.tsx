"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Printer, MessageCircle, Package } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { buildOrderEnquiryMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { Order } from "@/types";

function OrderDetailsContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { storeSettings, showToast } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    const orderNumber = searchParams.get("orderNumber");
    const email = searchParams.get("email");
    const endpoint =
      orderNumber && email
        ? `/api/orders/track/${encodeURIComponent(orderNumber)}?email=${encodeURIComponent(email)}`
        : `/api/orders/${params.id}`;

    apiFetch<Order>(endpoint)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [params?.id, searchParams]);

  if (loading) {
    return <div className="max-w-4xl mx-auto p-12 text-center text-sm text-[#66734B]">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#344B35]">Order Not Found</h1>
        <Link href="/track-order" className="inline-block rounded-full bg-[#344B35] text-white px-6 py-3 text-sm font-semibold">
          Track an Order
        </Link>
      </div>
    );
  }

  const handleWhatsAppOrder = () => {
    const url = buildWhatsAppUrl(storeSettings.whatsAppNumber, buildOrderEnquiryMessage(order));
    if (!url) {
      showToast("WhatsApp Business number is not yet configured in Store Settings.", "info");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#A8B49A]/25 pb-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-8 h-8 text-[#B28A42] shrink-0" />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#66734B]">Order Reference</p>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#344B35]">
                {order.orderNumber}
              </h1>
              <p className="text-xs text-[#66734B] mt-1">
                Placed on {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#344B35]/30 px-4 py-2 text-xs font-semibold text-[#344B35] hover:bg-[#F3EBDD]"
            >
              <Printer className="w-4 h-4" /> Print Invoice
            </button>
            <button
              onClick={handleWhatsAppOrder}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#344B35] text-white px-4 py-2 text-xs font-semibold hover:bg-[#66734B]"
            >
              <MessageCircle className="w-4 h-4 text-[#B28A42]" /> Order Enquiry on WhatsApp
            </button>
          </div>
        </div>

        {/* Statuses */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#F8F4E9] rounded-2xl p-4 text-xs">
          <div>
            <p className="text-[#66734B]">Order Status</p>
            <p className="font-semibold text-[#344B35] mt-0.5">{order.orderStatus}</p>
          </div>
          <div>
            <p className="text-[#66734B]">Payment Status</p>
            <p className="font-semibold text-[#344B35] mt-0.5">{order.paymentStatus}</p>
          </div>
          <div>
            <p className="text-[#66734B]">Tracking</p>
            <p className="font-semibold text-[#344B35] mt-0.5">{order.trackingNumber || "Pending Dispatch"}</p>
          </div>
          <div>
            <p className="text-[#66734B]">Total Payable</p>
            <p className="font-semibold text-[#344B35] mt-0.5">₹{order.totalAmount.toFixed(2)}</p>
          </div>
        </div>

        {/* Items */}
        <div className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#344B35]">Items</h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 border-b border-[#A8B49A]/20 pb-3 text-sm">
              <div>
                <p className="font-semibold text-[#344B35]">{item.productName}</p>
                <p className="text-xs text-[#66734B] flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-[#B28A42]" />
                  {item.variantName} · {item.packagingTypeName} · SKU: {item.sku} · Qty: {item.quantity}
                </p>
              </div>
              <p className="font-semibold text-[#344B35]">₹{item.totalPrice.toFixed(2)}</p>
            </div>
          ))}
        </div>

        {/* Address & Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-sm">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#344B35] mb-1">Delivery Address</h3>
            <p className="text-[#66734B]">
              {order.customerName} ({order.customerPhone})<br />
              {order.houseFlatNumber}, {order.street}, {order.area}<br />
              {order.city}, {order.state} - {order.pinCode}
              {order.landmark ? <><br />Landmark: {order.landmark}</> : null}
            </p>
          </div>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-[#66734B]">
              <span>Subtotal</span><span>₹{order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#66734B]">
              <span>Discount</span><span>-₹{order.discountAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#66734B]">
              <span>Shipping</span><span>₹{order.shippingCharge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base text-[#344B35] pt-2 border-t border-[#A8B49A]/25">
              <span>Total</span><span>₹{order.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-[#66734B]">Loading order...</div>}>
      <OrderDetailsContent />
    </Suspense>
  );
}
