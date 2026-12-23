"use client";

import React, { useState } from "react";
import { Package, MapPin, CreditCard, X } from "lucide-react";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { Order } from "@/types";

const ORDER_STATUSES = [
  { value: "Pending", label: "Pending" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Processing", label: "Processing" },
  { value: "Shipped", label: "Shipped" },
  { value: "OutForDelivery", label: "Out for Delivery" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "PaymentFailed", label: "Payment Failed" },
];

function formatStatusLabel(status: string): string {
  return ORDER_STATUSES.find((s) => s.value === status)?.label || status;
}

export function AdminOrdersTab({ orders, onReload }: { orders: Order[]; onReload: () => void }) {
  const { showToast } = useStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [tracking, setTracking] = useState("");
  const [carrier, setCarrier] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = orders.filter((o) => {
    const matchStatus = !statusFilter || o.orderStatus === statusFilter;
    const term = search.trim().toLowerCase();
    const matchSearch =
      !term ||
      o.orderNumber.toLowerCase().includes(term) ||
      o.customerName.toLowerCase().includes(term) ||
      o.customerEmail.toLowerCase().includes(term) ||
      o.customerPhone.toLowerCase().includes(term);
    return matchStatus && matchSearch;
  });

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/orders/${editingOrder.id}/status`, {
        method: "PUT",
        body: JSON.stringify({
          orderStatus: nextStatus,
          trackingNumber: tracking,
          shippingCarrier: carrier,
          notes,
        }),
      });
      showToast("Order updated.", "success");
      setEditingOrder(null);
      onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update order.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          placeholder="Search order #, customer, email, phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-2 text-sm w-full sm:flex-1 sm:min-w-[220px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#A8B49A]/30 text-xs uppercase text-[#66734B]">
              <th className="py-3 pr-4">Order #</th>
              <th className="py-3 pr-4">Date</th>
              <th className="py-3 pr-4">Customer</th>
              <th className="py-3 pr-4">Items</th>
              <th className="py-3 pr-4">Total</th>
              <th className="py-3 pr-4">Payment</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} className="border-b border-[#A8B49A]/15">
                <td className="py-3 pr-4 font-semibold text-[#344B35]">{o.orderNumber}</td>
                <td className="py-3 pr-4 text-xs text-[#66734B]">
                  {new Date(o.createdAt).toLocaleDateString()}
                </td>
                <td className="py-3 pr-4">
                  <p className="font-medium">{o.customerName}</p>
                  <p className="text-xs text-[#66734B]">{o.customerPhone}</p>
                </td>
                <td className="py-3 pr-4 text-xs text-[#66734B]">{o.items.length} item(s)</td>
                <td className="py-3 pr-4 font-semibold">₹{o.totalAmount.toFixed(2)}</td>
                <td className="py-3 pr-4 text-xs">
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${o.paymentStatus === "Paid" ? "bg-emerald-50 text-emerald-800" : "bg-[#F3EBDD] text-[#79583D]"}`}>
                    {o.paymentStatus}
                  </span>
                </td>
                <td className="py-3 pr-4">
                  <span className="px-2.5 py-1 rounded-full bg-[#F3EBDD] text-xs font-semibold">
                    {formatStatusLabel(o.orderStatus)}
                  </span>
                </td>
                <td className="py-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingOrder(o);
                      setNextStatus(o.orderStatus);
                      setTracking(o.trackingNumber || "");
                      setCarrier(o.shippingCarrier || "");
                      setNotes(o.notes || "");
                    }}
                    className="text-xs font-semibold text-[#B28A42] hover:underline"
                  >
                    View &amp; Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#A8B49A]/25 pb-3">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#344B35]">
                  Order {editingOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#66734B]">
                  Placed {new Date(editingOrder.createdAt).toLocaleString()} · Updated {new Date(editingOrder.updatedAt).toLocaleString()}
                </p>
              </div>
              <button type="button" onClick={() => setEditingOrder(null)} className="p-1 text-[#66734B] hover:text-[#344B35]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Delivery Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F8F4E9] rounded-xl p-4">
              <div className="space-y-1">
                <p className="font-semibold text-[#344B35] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#B28A42]" /> Customer &amp; Delivery Address
                </p>
                <p className="font-medium text-[#344B35]">{editingOrder.customerName}</p>
                <p className="text-[#66734B]">{editingOrder.customerEmail} · {editingOrder.customerPhone}</p>
                <p className="text-[#66734B]">
                  {editingOrder.houseFlatNumber}, {editingOrder.street}, {editingOrder.area}, {editingOrder.city}, {editingOrder.state} - {editingOrder.pinCode}
                  {editingOrder.landmark ? ` (Landmark: ${editingOrder.landmark})` : ""}
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-[#344B35] flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#B28A42]" /> Payment &amp; Billing
                </p>
                <p className="text-[#66734B]">Payment Status: <strong className="text-[#344B35]">{editingOrder.paymentStatus}</strong></p>
                <p className="text-[#66734B]">Subtotal: ₹{editingOrder.subtotal.toFixed(2)} | Discount: ₹{editingOrder.discountAmount.toFixed(2)} | Shipping: ₹{editingOrder.shippingCharge.toFixed(2)}</p>
                <p className="font-semibold text-[#344B35]">Total: ₹{editingOrder.totalAmount.toFixed(2)}</p>
                {editingOrder.payments?.[0] && (
                  <p className="text-[11px] text-[#66734B]">
                    Razorpay: {editingOrder.payments[0].razorpayPaymentId || editingOrder.payments[0].razorpayOrderId || editingOrder.payments[0].status}
                    {editingOrder.payments[0].failureReason ? ` (${editingOrder.payments[0].failureReason})` : ""}
                  </p>
                )}
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider font-semibold text-[#66734B]">Ordered Items</p>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {editingOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 text-xs border-b border-[#A8B49A]/20 pb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={resolveAssetUrl(item.imageUrl)} alt={item.productName} className="w-10 h-10 rounded-lg object-cover bg-[#F3EBDD]" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#344B35] truncate">{item.productName}</p>
                        <p className="text-[#66734B] flex items-center gap-1">
                          <Package className="w-3 h-3 text-[#B28A42]" />
                          {item.variantName} · {item.packagingTypeName} · SKU: {item.sku} · ₹{item.unitPrice.toFixed(2)} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold text-[#344B35]">₹{item.totalPrice.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Update Form */}
            <form onSubmit={handleSaveStatus} className="space-y-3 pt-2 border-t border-[#A8B49A]/25">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#66734B] mb-1">Order Status</label>
                  <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2 text-sm">
                    {ORDER_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#66734B] mb-1">Shipping Carrier</label>
                  <input placeholder="e.g. Delhivery, BlueDart" value={carrier} onChange={(e) => setCarrier(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#66734B] mb-1">Tracking Number</label>
                  <input placeholder="AWB / Tracking ID" value={tracking} onChange={(e) => setTracking(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#66734B] mb-1">Order Notes</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2 text-sm" />
              </div>

              {nextStatus === "Cancelled" && editingOrder.orderStatus !== "Cancelled" && editingOrder.paymentStatus === "Paid" && (
                <p className="text-xs text-[#79583D] bg-[#F3EBDD] px-3 py-2 rounded-xl">
                  Cancelling this paid order will automatically restore product inventory quantities.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setEditingOrder(null)} className="px-4 py-2 text-xs font-semibold text-[#66734B]">
                  Close
                </button>
                <button type="submit" disabled={saving} className="rounded-full bg-[#344B35] text-white px-5 py-2 text-xs font-semibold disabled:opacity-50">
                  {saving ? "Saving..." : "Update Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
