"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { User, Package, MapPin, Heart, Lock, LogOut, Trash2, Plus } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiFetch } from "@/lib/api";
import { Address, Order } from "@/types";

type TabKey = "dashboard" | "profile" | "orders" | "addresses" | "wishlist" | "password";

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, logout, wishlist, moveWishlistToCart, showToast } = useStore();
  const initialTab = (searchParams.get("tab") as TabKey) || "dashboard";
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const [newAddr, setNewAddr] = useState({
    fullName: "",
    phone: "",
    houseFlatNumber: "",
    street: "",
    area: "",
    city: "",
    state: "",
    pinCode: "",
    landmark: "",
    isDefault: true,
  });

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setPhone(user.phoneNumber || "");
    apiFetch<Order[]>("/api/orders/my-orders").then(setOrders).catch(() => setOrders([]));
    apiFetch<Address[]>("/api/auth/addresses").then(setAddresses).catch(() => setAddresses([]));
  }, [user]);

  if (authLoading || !user) {
    return <div className="max-w-5xl mx-auto p-12 text-center text-sm text-[#66734B]">Loading your account...</div>;
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/auth/me", {
        method: "PUT",
        body: JSON.stringify({ fullName, phoneNumber: phone }),
      });
      showToast("Profile updated.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update profile.", "error");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiFetch<Address>("/api/auth/addresses", {
        method: "POST",
        body: JSON.stringify(newAddr),
      });
      setAddresses((prev) => [created, ...prev]);
      setNewAddr({
        fullName: "", phone: "", houseFlatNumber: "", street: "", area: "", city: "", state: "", pinCode: "", landmark: "", isDefault: false,
      });
      showToast("Address saved.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save address.", "error");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await apiFetch(`/api/auth/addresses/${id}`, { method: "DELETE" });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast("Address deleted.", "info");
    } catch {
      showToast("Failed to delete address.", "error");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify(pwForm),
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showToast("Password changed successfully.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not change password.", "error");
    }
  };

  const navItems: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "dashboard", label: "Dashboard", icon: User },
    { key: "profile", label: "My Profile", icon: User },
    { key: "orders", label: "My Orders", icon: Package },
    { key: "addresses", label: "My Addresses", icon: MapPin },
    { key: "wishlist", label: "My Wishlist", icon: Heart },
    { key: "password", label: "Change Password", icon: Lock },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35] mb-8">
        My Account
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Mobile & Tablet Horizontal Nav */}
        <div className="lg:hidden flex overflow-x-auto gap-2 pb-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                tab === item.key ? "bg-[#344B35] text-white" : "bg-white text-[#344B35] border border-[#A8B49A]/35"
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          ))}
          <button
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 bg-white text-[#79583D] border border-[#A8B49A]/35"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>

        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white rounded-2xl p-4 border border-[#A8B49A]/30 space-y-1.5 botanical-shadow">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  tab === item.key ? "bg-[#344B35] text-white" : "text-[#344B35] hover:bg-[#F8F4E9]"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
            <button
              onClick={() => {
                logout();
                router.push("/");
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-[#79583D] hover:bg-[#F3EBDD]"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 min-w-0 bg-white rounded-2xl p-4 sm:p-8 border border-[#A8B49A]/30 botanical-shadow">
          {tab === "dashboard" && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#344B35]">Namaste, {user.fullName}</h2>
                <p className="text-sm text-[#66734B] mt-1">{user.email}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-[#F8F4E9] p-5 border border-[#A8B49A]/30">
                  <p className="text-xs text-[#66734B]">Total Orders</p>
                  <p className="font-serif text-3xl font-semibold text-[#344B35] mt-1">{orders.length}</p>
                </div>
                <div className="rounded-2xl bg-[#F8F4E9] p-5 border border-[#A8B49A]/30">
                  <p className="text-xs text-[#66734B]">Saved Addresses</p>
                  <p className="font-serif text-3xl font-semibold text-[#344B35] mt-1">{addresses.length}</p>
                </div>
                <div className="rounded-2xl bg-[#F8F4E9] p-5 border border-[#A8B49A]/30">
                  <p className="text-xs text-[#66734B]">Wishlist Items</p>
                  <p className="font-serif text-3xl font-semibold text-[#344B35] mt-1">{wishlist.length}</p>
                </div>
              </div>
            </div>
          )}

          {tab === "profile" && (
            <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-md">
              <h2 className="font-serif text-2xl font-semibold text-[#344B35]">My Profile</h2>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
              />
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full rounded-xl border border-[#A8B49A]/30 bg-gray-100 px-4 py-3 text-sm text-[#66734B]"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number"
                className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
              />
              <button type="submit" className="rounded-full bg-[#344B35] text-white px-6 py-3 text-sm font-semibold">
                Save Profile
              </button>
            </form>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#344B35]">My Orders</h2>
              {orders.length === 0 ? (
                <div className="rounded-2xl bg-[#F8F4E9] p-6 text-center space-y-3">
                  <p className="text-sm text-[#66734B]">You have not placed any orders yet.</p>
                  <Link href="/shop" className="inline-block rounded-full bg-[#344B35] text-white px-5 py-2 text-xs font-semibold">
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((o) => (
                    <div key={o.id} className="rounded-2xl bg-[#F8F4E9] p-4 sm:p-5 border border-[#A8B49A]/30 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#344B35]">{o.orderNumber}</p>
                          <p className="text-xs text-[#66734B]">
                            Placed on {new Date(o.createdAt).toLocaleString()} · {o.items.length} item(s) · Total: ₹{o.totalAmount.toFixed(2)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 rounded-full bg-white text-xs font-semibold text-[#66734B]">
                            Payment: {o.paymentStatus}
                          </span>
                          <span className="px-3 py-1 rounded-full bg-[#344B35] text-xs font-semibold text-[#F8F4E9]">
                            {o.orderStatus === "OutForDelivery" ? "Out for Delivery" : o.orderStatus}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-[#66734B] flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#A8B49A]/25">
                        <span className="truncate">
                          {o.items.map((it) => `${it.productName} × ${it.quantity}`).join(", ")}
                        </span>
                        <div className="flex items-center gap-3 shrink-0">
                          {o.trackingNumber && (
                            <span className="text-[#344B35]">Tracking: {o.trackingNumber}</span>
                          )}
                          <Link
                            href={`/orders/${o.id}`}
                            className="font-semibold text-[#B28A42] hover:underline"
                          >
                            View Order Details →
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "addresses" && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl font-semibold text-[#344B35]">My Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((a) => (
                  <div key={a.id} className="rounded-2xl bg-[#F8F4E9] p-4 border border-[#A8B49A]/30 flex justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#344B35]">{a.fullName} {a.isDefault ? "(Default)" : ""}</p>
                      <p className="text-[#66734B] mt-1">
                        {a.houseFlatNumber}, {a.street}, {a.area}, {a.city}, {a.state} - {a.pinCode}
                      </p>
                      <p className="text-[#79583D] mt-1">{a.phone}</p>
                    </div>
                    <button onClick={() => handleDeleteAddress(a.id)} className="text-[#79583D] hover:text-red-700 self-start">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddAddress} className="pt-4 border-t border-[#A8B49A]/25 space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[#344B35] flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Add New Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required placeholder="Full Name" value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
                  <input required placeholder="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
                  <input required placeholder="House / Flat No." value={newAddr.houseFlatNumber} onChange={(e) => setNewAddr({ ...newAddr, houseFlatNumber: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
                  <input required placeholder="Street" value={newAddr.street} onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
                  <input required placeholder="Area" value={newAddr.area} onChange={(e) => setNewAddr({ ...newAddr, area: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
                  <input required placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
                  <input required placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
                  <input required placeholder="PIN Code" value={newAddr.pinCode} onChange={(e) => setNewAddr({ ...newAddr, pinCode: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
                </div>
                <button type="submit" className="rounded-full bg-[#344B35] text-white px-6 py-2.5 text-sm font-semibold">
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === "wishlist" && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#344B35]">My Wishlist</h2>
              {wishlist.length === 0 ? (
                <p className="text-sm text-[#66734B]">No saved items yet.</p>
              ) : (
                <div className="space-y-3">
                  {wishlist.map((w) => (
                    <div key={w.id} className="rounded-xl bg-[#F8F4E9] p-4 flex items-center justify-between gap-4">
                      <Link href={`/products/${w.productSlug}`} className="font-semibold text-sm text-[#344B35]">
                        {w.productName}
                      </Link>
                      <button
                        onClick={() => moveWishlistToCart(w.id)}
                        className="rounded-full bg-[#344B35] text-white px-4 py-2 text-xs font-semibold"
                      >
                        Move to Cart
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "password" && (
            <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
              <h2 className="font-serif text-2xl font-semibold text-[#344B35]">Change Password</h2>
              <input type="password" required placeholder="Current Password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm" />
              <input type="password" required minLength={8} placeholder="New Password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm" />
              <input type="password" required placeholder="Confirm New Password" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm" />
              <button type="submit" className="rounded-full bg-[#344B35] text-white px-6 py-3 text-sm font-semibold">
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto p-12 text-center text-sm text-[#66734B]">Loading your account...</div>}>
      <AccountContent />
    </Suspense>
  );
}
