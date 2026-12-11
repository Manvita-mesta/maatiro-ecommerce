"use client";

import React, { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

export interface InventoryRow {
  variantId: string;
  productId: string;
  productName: string;
  variantName: string;
  packagingType: string;
  packSizeLabel?: string;
  weightOrVolume?: string;
  sku: string;
  price?: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
}

export function AdminInventoryTab({ rows, onReload }: { rows: InventoryRow[]; onReload: () => void }) {
  const { showToast } = useStore();
  const [drafts, setDrafts] = useState<Record<string, number>>({});

  const handleAdjust = async (row: InventoryRow) => {
    const newQty = drafts[row.variantId] ?? row.stockQuantity;
    try {
      await apiFetch("/api/admin/inventory/adjust", {
        method: "POST",
        body: JSON.stringify({
          productVariantId: row.variantId,
          newStockQuantity: newQty,
          lowStockThreshold: row.lowStockThreshold,
          reason: "ManualAdjustment",
        }),
      });
      showToast(`Stock updated for ${row.sku}.`, "success");
      onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not adjust stock.", "error");
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[#A8B49A]/30 text-xs uppercase text-[#66734B]">
            <th className="py-3 pr-4">Product &amp; Variant</th>
            <th className="py-3 pr-4">Packaging</th>
            <th className="py-3 pr-4">SKU</th>
            <th className="py-3 pr-4">Price</th>
            <th className="py-3 pr-4">Status</th>
            <th className="py-3 pr-4">Stock Qty</th>
            <th className="py-3">Save</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.variantId} className="border-b border-[#A8B49A]/15">
              <td className="py-3 pr-4">
                <p className="font-semibold text-[#344B35]">{r.productName}</p>
                <p className="text-xs text-[#66734B]">{r.variantName} {r.weightOrVolume ? `(${r.weightOrVolume})` : ""}</p>
              </td>
              <td className="py-3 pr-4 text-xs">{r.packagingType}</td>
              <td className="py-3 pr-4 text-xs font-mono">{r.sku}</td>
              <td className="py-3 pr-4 text-xs">{r.price ? `₹${r.price.toFixed(2)}` : "Unpriced"}</td>
              <td className="py-3 pr-4">
                {r.isOutOfStock ? (
                  <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800 text-[11px] font-semibold">Out of Stock</span>
                ) : r.isLowStock ? (
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">Low Stock</span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold">In Stock</span>
                )}
              </td>
              <td className="py-3 pr-4">
                <input
                  type="number"
                  min={0}
                  value={drafts[r.variantId] ?? r.stockQuantity}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [r.variantId]: Number(e.target.value) }))}
                  className="w-20 rounded-lg border border-[#A8B49A]/50 bg-[#F8F4E9] px-2.5 py-1.5 text-xs"
                />
              </td>
              <td className="py-3">
                <button onClick={() => handleAdjust(r)} className="text-xs font-semibold text-[#344B35] hover:text-[#B28A42]">
                  Save
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
