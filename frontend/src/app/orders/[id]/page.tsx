"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle, Printer, MessageCircle, Package, ShoppingBag, Truck } from "lucide-react";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { buildOrderEnquiryMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { Order } from "@/types";

const PROGRESS_STEPS = [
  { key: "Pending", label: "Pending" },
  { key: "Confirmed", label: "Confirmed" },
  { key: "Processing", label: "Processing" },
  { key: "Shipped", label: "Shipped" },
  { key: "OutForDelivery", label: "Out for Delivery" },
  { key: "Delivered", label: "Delivered" },
];

function formatOrderStatus(status: string): string {
  if (status === "OutForDelivery") return "Out for Delivery";
  if (status === "PaymentFailed") return "Payment Failed";
  return status;
}

function OrderDetailsContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { user, storeSettings, shippingSettings, showToast } = useStore();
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

  const latestPayment = order.payments?.[0];
  const isPaid = order.paymentStatus === "Paid";
  const isFailedOrCancelled = order.orderStatus === "Cancelled" || order.orderStatus === "PaymentFailed";
  const currentStepIdx = PROGRESS_STEPS.findIndex((s) => s.key === order.orderStatus);

  const handleWhatsAppOrder = () => {
    const url = buildWhatsAppUrl(storeSettings.whatsAppNumber, buildOrderEnquiryMessage(order));
    if (!url) {
      showToast("WhatsApp Business number is not yet configured in Store Settings.", "info");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-6">
      <div className="bg-white rounded-3xl p-4 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-6">
        {/* Confirmation Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#A8B49A]/25 pb-5">
          <div className="flex items-start gap-3 min-w-0">
            {isPaid ? (
              <CheckCircle2 className="w-8 h-8 sm:w-9 sm:h-9 text-[#344B35] shrink-0" />
            ) : isFailedOrCancelled ? (
              <XCircle className="w-8 h-8 sm:w-9 sm:h-9 text-red-600 shrink-0" />
            ) : (
              <Clock className="w-8 h-8 sm:w-9 sm:h-9 text-[#B28A42] shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">
                {isPaid
                  ? "Order Confirmed"
                  : isFailedOrCancelled
                  ? formatOrderStatus(order.orderStatus)
                  : "Order Recorded — Payment Pending"}
              </p>
              <h1 className="font-serif text-xl sm:text-3xl font-semibold text-[#344B35] mt-0.5 break-all">
                {order.orderNumber}
              </h1>
              <p className="text-xs text-[#66734B] mt-1">
                Placed on {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#344B35]/30 px-4 py-2 text-xs font-semibold text-[#344B35] hover:bg-[#F3EBDD]"
            >
              <Printer className="w-4 h-4" /> Print Invoice
            </button>
            <button
              type="button"
              onClick={handleWhatsAppOrder}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#344B35] text-white px-4 py-2 text-xs font-semibold hover:bg-[#66734B]"
            >
              <MessageCircle className="w-4 h-4 text-[#B28A42]" /> Order Enquiry
            </button>
          </div>
        </div>

        {/* Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#F8F4E9] rounded-2xl p-4 text-xs">
          <div>
            <p className="text-[#66734B]">Order Status</p>
            <p className="font-semibold text-[#344B35] mt-0.5">{formatOrderStatus(order.orderStatus)}</p>
          </div>
          <div>
            <p className="text-[#66734B]">Payment Status</p>
            <p className="font-semibold text-[#344B35] mt-0.5">{order.paymentStatus}</p>
          </div>
          <div>
            <p className="text-[#66734B]">Payment Method</p>
            <p className="font-semibold text-[#344B35] mt-0.5">
              {latestPayment?.method
                ? `Razorpay (${latestPayment.method.toUpperCase()})`
                : latestPayment?.gateway || "Razorpay"}
            </p>
          </div>
          <div>
            <p className="text-[#66734B]">Total Amount</p>
            <p className="font-semibold text-[#344B35] mt-0.5">₹{order.totalAmount.toFixed(2)}</p>
          </div>
        </div>

        {/* Progress Tracker */}
        {!isFailedOrCancelled && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#344B35] flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#B28A42]" /> Order Progress
              </span>
              {shippingSettings.estimatedDeliveryDays && (
                <span className="text-[#66734B]">
                  Expected Delivery: <strong className="text-[#344B35]">{shippingSettings.estimatedDeliveryDays}</strong>
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {PROGRESS_STEPS.map((step, idx) => {
                const reached = currentStepIdx >= idx;
                return (
                  <div
                    key={step.key}
                    className={`rounded-xl px-2.5 py-2 text-center text-[11px] font-medium border ${
                      reached
                        ? "bg-[#344B35] text-[#F8F4E9] border-[#344B35]"
                        : "bg-[#F8F4E9] text-[#66734B] border-[#A8B49A]/30"
                    }`}
                  >
                    {step.label}
                  </div>
                );
              })}
            </div>
            {(order.shippingCarrier || order.trackingNumber) && (
              <p className="text-xs text-[#66734B]">
                Carrier: <strong className="text-[#344B35]">{order.shippingCarrier || "Assigned"}</strong> · Tracking ID:{" "}
                <strong className="text-[#344B35]">{order.trackingNumber || "Pending"}</strong>
              </p>
            )}
          </div>
        )}

        {/* Purchased Products */}
        <div className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#344B35]">Purchased Products</h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 border-b border-[#A8B49A]/20 pb-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={resolveAssetUrl(item.imageUrl)}
                  alt={item.productName}
                  className="w-12 h-12 rounded-lg object-cover bg-[#F3EBDD] shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-[#344B35] truncate">{item.productName}</p>
                  <p className="text-xs text-[#66734B] flex items-center gap-1 flex-wrap">
                    <Package className="w-3.5 h-3.5 text-[#B28A42]" />
                    {item.variantName} · {item.packagingTypeName} · ₹{item.unitPrice.toFixed(2)} × {item.quantity}
                  </p>
                </div>
              </div>
              <p className="font-semibold text-[#344B35] shrink-0">₹{item.totalPrice.toFixed(2)}</p>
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
              <span>Delivery Charges</span><span>₹{order.shippingCharge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base text-[#344B35] pt-2 border-t border-[#A8B49A]/25">
              <span>Total</span><span>₹{order.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-[#A8B49A]/25 print:hidden">
          <Link
            href={user ? "/account?tab=orders" : "/track-order"}
            className="inline-flex items-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white px-6 py-3 text-sm font-semibold transition-colors"
          >
            View My Orders
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full border border-[#344B35]/30 text-[#344B35] hover:bg-[#F3EBDD] px-6 py-3 text-sm font-semibold transition-colors"
          >
            <ShoppingBag className="w-4 h-4" /> Continue Shopping
          </Link>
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
