"use client";

import React, { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { Order } from "@/types";

const ORDER_STATUSES = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled", "PaymentFailed"];

export function AdminOrdersTab({ orders, onReload }: { orders: Order[]; onReload: () => void }) {
  const { showToast } = useStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [tracking, setTracking] = useState("");
  const [carrier, setCarrier] = useState("");

  const filtered = orders.filter((o) => {
    const matchStatus = !statusFilter || o.orderStatus === statusFilter;
    const term = search.trim().toLowerCase();
    const matchSearch =
      !term ||
      o.orderNumber.toLowerCase().includes(term) ||
      o.customerName.toLowerCase().includes(term) ||
      o.customerEmail.toLowerCase().includes(term);
    return matchStatus && matchSearch;
  });

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      await apiFetch(`/api/admin/orders/${editingOrder.id}/status`, {
        method: "PUT",
        body: JSON.stringify({
          orderStatus: nextStatus,
          trackingNumber: tracking,
          shippingCarrier: carrier,
        }),
      });
      showToast("Order updated.", "success");
      setEditingOrder(null);
      onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update order.", "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <input
          placeholder="Search order #, customer, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-2 text-sm flex-1 min-w-[220px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#A8B49A]/30 text-xs uppercase text-[#66734B]">
              <th className="py-3 pr-4">Order #</th>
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
                <td className="py-3 pr-4">
                  <p className="font-medium">{o.customerName}</p>
                  <p className="text-xs text-[#66734B]">{o.customerPhone}</p>
                </td>
                <td className="py-3 pr-4 text-xs text-[#66734B]">{o.items.length} item(s)</td>
                <td className="py-3 pr-4 font-semibold">₹{o.totalAmount.toFixed(2)}</td>
                <td className="py-3 pr-4 text-xs">{o.paymentStatus}</td>
                <td className="py-3 pr-4">
                  <span className="px-2.5 py-1 rounded-full bg-[#F3EBDD] text-xs font-semibold">{o.orderStatus}</span>
                </td>
                <td className="py-3">
                  <button
                    onClick={() => {
                      setEditingOrder(o);
                      setNextStatus(o.orderStatus);
                      setTracking(o.trackingNumber || "");
                      setCarrier(o.shippingCarrier || "");
                    }}
                    className="text-xs font-semibold text-[#B28A42] hover:underline"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveStatus} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-serif text-xl font-semibold text-[#344B35]">Update {editingOrder.orderNumber}</h3>
            <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm">
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input placeholder="Shipping Carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            <input placeholder="Tracking Number" value={tracking} onChange={(e) => setTracking(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingOrder(null)} className="px-4 py-2 text-xs font-semibold text-[#66734B]">Cancel</button>
              <button type="submit" className="rounded-full bg-[#344B35] text-white px-5 py-2 text-xs font-semibold">Update Order</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
