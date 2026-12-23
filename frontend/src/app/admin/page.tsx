"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Users,
  TicketPercent,
  MessageSquare,
  Settings,
  Plus,
  Edit,
  Trash2,
  ShieldAlert,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { AdminDashboardStats, Category, Order, PackagingType, Product } from "@/types";
import { AdminProductEditor } from "@/components/admin/AdminProductEditor";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";
import { AdminInventoryTab, InventoryRow } from "@/components/admin/AdminInventoryTab";
import { AdminSettingsTab } from "@/components/admin/AdminSettingsTab";

type AdminTab = "overview" | "products" | "inventory" | "orders" | "customers" | "coupons" | "engagement" | "settings";

interface CustomerRow {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  isActive: boolean;
  orderCount: number;
  totalSpent: number;
}

interface CouponRow {
  id: string;
  code: string;
  description?: string;
  discountType: string;
  discountValue: number;
  usedCount: number;
  isActive: boolean;
}

interface ReviewRow {
  id: string;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
}

interface MessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface SubscriberRow {
  id: string;
  email: string;
  subscribedAt: string;
}

export default function AdminPage() {
  const { user, authLoading, showToast } = useStore();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [packagingTypes, setPackagingTypes] = useState<PackagingType[]>([]);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [newCoupon, setNewCoupon] = useState({
    code: "",
    description: "",
    discountType: "Percentage",
    discountValue: 10,
    minOrderAmount: "",
    isActive: true,
  });

  const isAdmin = user?.roles?.includes("Admin");

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [st, prods, cats, pkgs, inv, ords, custs, coups, revs, msgs, subs] = await Promise.all([
        apiFetch<AdminDashboardStats>("/api/admin/dashboard"),
        apiFetch<Product[]>("/api/admin/products"),
        apiFetch<Category[]>("/api/admin/categories"),
        apiFetch<PackagingType[]>("/api/catalog/packaging-types"),
        apiFetch<InventoryRow[]>("/api/admin/inventory"),
        apiFetch<Order[]>("/api/admin/orders"),
        apiFetch<CustomerRow[]>("/api/admin/customers"),
        apiFetch<CouponRow[]>("/api/admin/coupons"),
        apiFetch<ReviewRow[]>("/api/admin/reviews"),
        apiFetch<MessageRow[]>("/api/admin/messages"),
        apiFetch<SubscriberRow[]>("/api/admin/subscribers"),
      ]);
      setStats(st);
      setProducts(prods);
      setCategories(cats);
      setPackagingTypes(pkgs);
      setInventory(inv);
      setOrders(ords);
      setCustomers(custs);
      setCoupons(coups);
      setReviews(revs);
      setMessages(msgs);
      setSubscribers(subs);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load admin data.", "error");
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (authLoading) {
    return <div className="p-16 text-center text-sm text-[#66734B]">Checking administrator permissions...</div>;
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <ShieldAlert className="w-12 h-12 text-[#B28A42] mx-auto" />
        <h1 className="font-serif text-3xl font-semibold text-[#344B35]">Administrator Access Required</h1>
        <p className="text-sm text-[#66734B]">
          Sign in with an account holding the Admin role to manage products, packaging, inventory, orders, and store settings.
        </p>
        <Link href="/login" className="inline-block rounded-full bg-[#344B35] text-white px-7 py-3 text-sm font-semibold">
          Go to Login
        </Link>
      </div>
    );
  }

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Delete or archive this product?")) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: "DELETE" });
      showToast("Product removed/archived.", "info");
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete product.", "error");
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: newCoupon.code,
          description: newCoupon.description || null,
          discountType: newCoupon.discountType,
          discountValue: Number(newCoupon.discountValue),
          minOrderAmount: newCoupon.minOrderAmount ? Number(newCoupon.minOrderAmount) : null,
          maxDiscountAmount: null,
          usageLimit: null,
          expiresAt: null,
          isActive: newCoupon.isActive,
        }),
      });
      setNewCoupon({ code: "", description: "", discountType: "Percentage", discountValue: 10, minOrderAmount: "", isActive: true });
      showToast("Coupon created.", "success");
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create coupon.", "error");
    }
  };

  const tabs: { key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "products", label: "Products & Packaging", icon: Package },
    { key: "inventory", label: "Inventory", icon: Boxes },
    { key: "orders", label: "Orders", icon: ShoppingCart },
    { key: "customers", label: "Customers", icon: Users },
    { key: "coupons", label: "Coupons", icon: TicketPercent },
    { key: "engagement", label: "Reviews & Messages", icon: MessageSquare },
    { key: "settings", label: "Store & Shipping", icon: Settings },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">MAATIRO Operations</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35]">Admin Dashboard</h1>
        </div>
        <button
          onClick={() => {
            setEditingProduct(null);
            setEditorOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white px-5 py-2.5 text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Horizontal Scrollable Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-4 mb-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === t.key ? "bg-[#344B35] text-white" : "bg-white text-[#344B35] border border-[#A8B49A]/35 hover:bg-[#F3EBDD]"
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl p-4 sm:p-8 border border-[#A8B49A]/30 botanical-shadow min-w-0">
        {tab === "overview" && stats && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: "Total Orders", value: stats.totalOrders },
                { label: "Total Revenue", value: `₹${stats.totalRevenue.toFixed(0)}` },
                { label: "Customers", value: stats.totalCustomers },
                { label: "Products", value: stats.totalProducts },
                { label: "Pending Orders", value: stats.pendingOrders },
                { label: "Low Stock Alerts", value: stats.lowStockProducts },
              ].map((card) => (
                <div key={card.label} className="rounded-2xl bg-[#F8F4E9] p-4 border border-[#A8B49A]/30">
                  <p className="text-[11px] uppercase tracking-wider text-[#66734B] font-semibold">{card.label}</p>
                  <p className="font-serif text-2xl font-semibold text-[#344B35] mt-1">{card.value}</p>
                </div>
              ))}
            </div>

            {stats.unpricedVariants > 0 && (
              <div className="rounded-2xl bg-[#F3EBDD] p-4 border border-[#B28A42]/40 text-xs text-[#344B35]">
                <strong>Action Required:</strong> {stats.unpricedVariants} product variant(s) currently have no price configured. Open <strong>Products &amp; Packaging</strong> to set confirmed selling prices, weights, and stock quantities before publishing.
              </div>
            )}

            <div>
              <h2 className="font-serif text-xl font-semibold text-[#344B35] mb-3">Recent Orders</h2>
              <AdminOrdersTab orders={stats.recentOrders} onReload={loadAll} />
            </div>
          </div>
        )}

        {tab === "products" && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#A8B49A]/30 text-xs uppercase text-[#66734B]">
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4">Variants &amp; Packaging</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-b border-[#A8B49A]/15">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <img src={resolveAssetUrl(p.images[0]?.imageUrl)} alt={p.name} className="w-12 h-12 rounded-xl object-cover bg-[#F3EBDD] shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#344B35]">{p.name}</p>
                            <p className="text-xs text-[#66734B]">{p.isFeatured ? "Featured" : "Standard"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#66734B]">{p.categoryName}</td>
                      <td className="py-3 pr-4 text-xs">
                        {p.variants.map((v) => (
                          <div key={v.id} className="text-[#344B35]">
                            {v.variantName} ({v.packagingTypeName}) — {v.price ? `₹${v.price}` : "Unpriced"} · Stock: {v.stockQuantity}
                          </div>
                        ))}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <span className={`px-2.5 py-1 rounded-full font-semibold ${p.isActive ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-700"}`}>
                          {p.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3 flex items-center gap-3">
                        <button
                          onClick={() => {
                            setEditingProduct(p);
                            setEditorOpen(true);
                          }}
                          className="text-[#344B35] hover:text-[#B28A42]"
                          aria-label="Edit product"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDeleteProduct(p.id)} className="text-[#79583D] hover:text-red-700" aria-label="Delete product">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "inventory" && <AdminInventoryTab rows={inventory} onReload={loadAll} />}
        {tab === "orders" && <AdminOrdersTab orders={orders} onReload={loadAll} />}

        {tab === "customers" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#A8B49A]/30 text-xs uppercase text-[#66734B]">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Phone</th>
                  <th className="py-3 pr-4">Orders</th>
                  <th className="py-3 pr-4">Total Spent</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-[#A8B49A]/15">
                    <td className="py-3 pr-4 font-semibold">{c.fullName}</td>
                    <td className="py-3 pr-4 text-xs">{c.email}</td>
                    <td className="py-3 pr-4 text-xs">{c.phoneNumber || "-"}</td>
                    <td className="py-3 pr-4">{c.orderCount}</td>
                    <td className="py-3 pr-4">₹{c.totalSpent.toFixed(2)}</td>
                    <td className="py-3">
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/admin/customers/${c.id}/toggle-active`, { method: "PATCH" });
                          loadAll();
                        }}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${c.isActive ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}
                      >
                        {c.isActive ? "Active" : "Disabled"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "coupons" && (
          <div className="space-y-6">
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-[#F8F4E9] p-4 rounded-2xl">
              <input required placeholder="CODE" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-white px-3 py-2 text-xs uppercase" />
              <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-white px-3 py-2 text-xs">
                <option value="Percentage">Percentage (%)</option>
                <option value="FixedAmount">Fixed (₹)</option>
              </select>
              <input type="number" required placeholder="Value" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })} className="rounded-xl border border-[#A8B49A]/50 bg-white px-3 py-2 text-xs" />
              <input type="number" placeholder="Min Order ₹" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: e.target.value })} className="rounded-xl border border-[#A8B49A]/50 bg-white px-3 py-2 text-xs" />
              <button type="submit" className="rounded-xl bg-[#344B35] text-white text-xs font-semibold py-2">Create Coupon</button>
            </form>
            <div className="space-y-2">
              {coupons.map((cp) => (
                <div key={cp.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F8F4E9] text-sm">
                  <div>
                    <span className="font-semibold text-[#344B35]">{cp.code}</span> — {cp.discountType} ({cp.discountValue}) · Used: {cp.usedCount}
                  </div>
                  <button
                    onClick={async () => {
                      await apiFetch(`/api/admin/coupons/${cp.id}`, { method: "DELETE" });
                      loadAll();
                    }}
                    className="text-xs text-[#79583D]"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "engagement" && (
          <div className="space-y-8">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#344B35] mb-3">Customer Reviews ({reviews.length})</h3>
              <div className="space-y-2">
                {reviews.map((r) => (
                  <div key={r.id} className="p-4 rounded-xl bg-[#F8F4E9] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#344B35]">{r.productName} · {r.authorName} ({r.rating}/5)</p>
                      <p className="text-[#66734B] mt-1">{r.comment}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/admin/reviews/${r.id}/approve`, { method: "PATCH" });
                          loadAll();
                        }}
                        className="px-3 py-1 rounded-full bg-[#344B35] text-white font-semibold"
                      >
                        {r.isApproved ? "Approved" : "Approve"}
                      </button>
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/admin/reviews/${r.id}`, { method: "DELETE" });
                          loadAll();
                        }}
                        className="px-3 py-1 rounded-full bg-white text-[#79583D]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-serif text-xl font-semibold text-[#344B35] mb-3">Contact Messages ({messages.length})</h3>
              <div className="space-y-2">
                {messages.map((m) => (
                  <div key={m.id} className="p-4 rounded-xl bg-[#F8F4E9] text-xs space-y-1">
                    <p className="font-semibold text-[#344B35]">{m.subject} — {m.name} ({m.email})</p>
                    <p className="text-[#66734B]">{m.message}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-serif text-xl font-semibold text-[#344B35] mb-3">Newsletter Subscribers ({subscribers.length})</h3>
              <div className="flex flex-wrap gap-2">
                {subscribers.map((s) => (
                  <span key={s.id} className="px-3 py-1.5 rounded-full bg-[#F8F4E9] text-xs text-[#344B35]">
                    {s.email}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "settings" && <AdminSettingsTab />}
      </div>

      {editorOpen && (
        <AdminProductEditor
          product={editingProduct}
          categories={categories}
          packagingTypes={packagingTypes}
          onClose={() => setEditorOpen(false)}
          onSaved={loadAll}
        />
      )}
    </div>
  );
}
