"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { ShippingSettings, StoreSettings } from "@/types";

export function AdminSettingsTab() {
  const { storeSettings, refreshStoreData, showToast } = useStore();
  const [store, setStore] = useState<StoreSettings>(storeSettings);
  const [shipping, setShipping] = useState<ShippingSettings>({
    flatRate: 0,
    freeShippingThreshold: 0,
    isFreeShippingEnabled: false,
    estimatedDeliveryDays: "",
  });

  useEffect(() => {
    setStore(storeSettings);
  }, [storeSettings]);

  useEffect(() => {
    apiFetch<ShippingSettings>("/api/store/shipping").then(setShipping).catch(() => {});
  }, []);

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/store-settings", {
        method: "PUT",
        body: JSON.stringify(store),
      });
      await refreshStoreData();
      showToast("Store settings saved.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save store settings.", "error");
    }
  };

  const handleSaveShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/shipping", {
        method: "PUT",
        body: JSON.stringify(shipping),
      });
      showToast("Shipping settings saved.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save shipping settings.", "error");
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSaveStore} className="space-y-4">
        <h3 className="font-serif text-xl font-semibold text-[#344B35]">Store, Contact &amp; Banner Settings</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm [&>div]:min-w-0">
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Announcement Bar Text</label>
            <input value={store.announcementText} onChange={(e) => setStore({ ...store, announcementText: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">WhatsApp Business Phone (e.g. 9198XXXXXXXX)</label>
            <input value={store.whatsAppNumber || ""} onChange={(e) => setStore({ ...store, whatsAppNumber: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Contact Email</label>
            <input value={store.contactEmail || ""} onChange={(e) => setStore({ ...store, contactEmail: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Contact Phone</label>
            <input value={store.contactPhone || ""} onChange={(e) => setStore({ ...store, contactPhone: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Instagram Handle</label>
            <input value={store.instagramHandle} onChange={(e) => setStore({ ...store, instagramHandle: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Instagram URL</label>
            <input value={store.instagramUrl} onChange={(e) => setStore({ ...store, instagramUrl: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Hero Heading</label>
            <input value={store.heroHeading} onChange={(e) => setStore({ ...store, heroHeading: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Hero Subheading</label>
            <input value={store.heroSubheading} onChange={(e) => setStore({ ...store, heroSubheading: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Business Address</label>
            <input value={store.businessAddress} onChange={(e) => setStore({ ...store, businessAddress: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
        </div>
        <button type="submit" className="rounded-full bg-[#344B35] text-white px-6 py-2.5 text-sm font-semibold">
          Save Store Settings
        </button>
      </form>

      <form onSubmit={handleSaveShipping} className="space-y-4 pt-6 border-t border-[#A8B49A]/30">
        <h3 className="font-serif text-xl font-semibold text-[#344B35]">Shipping Charge Rules</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Flat Shipping Rate (₹)</label>
            <input type="number" step="0.01" value={shipping.flatRate} onChange={(e) => setShipping({ ...shipping, flatRate: Number(e.target.value) })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Free Shipping Threshold (₹)</label>
            <input type="number" step="0.01" value={shipping.freeShippingThreshold} onChange={(e) => setShipping({ ...shipping, freeShippingThreshold: Number(e.target.value) })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#66734B] mb-1">Estimated Delivery</label>
            <input value={shipping.estimatedDeliveryDays || ""} onChange={(e) => setShipping({ ...shipping, estimatedDeliveryDays: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={shipping.isFreeShippingEnabled} onChange={(e) => setShipping({ ...shipping, isFreeShippingEnabled: e.target.checked })} className="accent-[#344B35]" />
          Enable Free Shipping Above Threshold
        </label>
        <button type="submit" className="rounded-full bg-[#344B35] text-white px-6 py-2.5 text-sm font-semibold">
          Save Shipping Rules
        </button>
      </form>
    </div>
  );
}
