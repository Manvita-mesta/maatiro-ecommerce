"use client";

import React from "react";
import Link from "next/link";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, MessageCircle, Package } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { resolveAssetUrl } from "@/lib/api";
import { buildCartEnquiryMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

export default function CartPage() {
  const { cart, updateCartItem, removeCartItem, storeSettings, showToast } = useStore();

  const handleCartWhatsApp = () => {
    const msg = buildCartEnquiryMessage(cart);
    const url = buildWhatsAppUrl(storeSettings.whatsAppNumber, msg);
    if (!url) {
      showToast("WhatsApp Business number is not yet configured in Store Settings.", "info");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-[#F3EBDD] mx-auto flex items-center justify-center text-[#B28A42]">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-[#344B35]">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-[#66734B]">
          Explore our collection of handmade herbal soaps, wild honey, Gulkand, Rose Sharbat, and Jamun Ark.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white px-7 py-3.5 text-sm font-semibold transition-colors"
        >
          Continue Shopping <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35] mb-8">
        Shopping Cart ({cart.totalItems} {cart.totalItems === 1 ? "item" : "items"})
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-[#A8B49A]/30 flex flex-col sm:flex-row gap-5 items-start sm:items-center botanical-shadow"
            >
              <Link href={`/products/${item.productSlug}`} className="w-24 h-24 rounded-xl overflow-hidden bg-[#F3EBDD] shrink-0">
                <img src={resolveAssetUrl(item.imageUrl)} alt={item.productName} className="w-full h-full object-cover" />
              </Link>

              <div className="flex-1 min-w-0 space-y-1">
                <Link href={`/products/${item.productSlug}`} className="font-serif text-xl font-semibold text-[#344B35] hover:text-[#B28A42]">
                  {item.productName}
                </Link>
                <p className="text-xs text-[#66734B] flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#B28A42]" />
                  {item.variantName} · {item.packagingTypeName}
                  {item.packSizeLabel ? ` (${item.packSizeLabel})` : ""}
                  {item.weightOrVolume ? ` · ${item.weightOrVolume}` : ""}
                </p>
                <p className="text-xs text-[#79583D]">
                  Unit price: ₹{item.effectiveUnitPrice.toFixed(2)} · Available stock: {item.availableStock}
                </p>
              </div>

              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="inline-flex items-center rounded-full border border-[#A8B49A]/40 bg-[#F8F4E9] px-1.5 py-0.5">
                  <button
                    onClick={() =>
                      item.quantity > 1
                        ? updateCartItem(item.id, item.quantity - 1)
                        : removeCartItem(item.id)
                    }
                    className="p-1.5 text-[#344B35]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => updateCartItem(item.id, item.quantity + 1)}
                    disabled={item.quantity >= item.availableStock}
                    className="p-1.5 text-[#344B35] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[85px]">
                  <p className="text-base font-semibold text-[#344B35]">₹{item.lineTotal.toFixed(2)}</p>
                </div>

                <button
                  onClick={() => removeCartItem(item.id)}
                  className="p-2 text-[#79583D] hover:text-red-700"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl p-6 border border-[#A8B49A]/30 space-y-4 botanical-shadow sticky top-28">
            <h2 className="font-serif text-2xl font-semibold text-[#344B35]">Order Summary</h2>

            <div className="space-y-2.5 text-sm border-b border-[#A8B49A]/25 pb-4">
              <div className="flex justify-between text-[#66734B]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#344B35]">₹{cart.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#66734B]">
                <span>Shipping</span>
                <span className="font-semibold text-[#344B35]">
                  {cart.shippingCharge > 0 ? `₹${cart.shippingCharge.toFixed(2)}` : "Calculated / Free"}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-baseline">
              <span className="font-serif text-xl font-semibold text-[#344B35]">Estimated Total</span>
              <span className="text-2xl font-semibold text-[#344B35]">₹{cart.estimatedTotal.toFixed(2)}</span>
            </div>

            {(cart.hasStockIssues || cart.hasUnpricedItems) && (
              <p className="text-xs text-[#79583D] bg-[#F3EBDD] p-3 rounded-xl">
                Please ensure all items have valid prices and stock quantities before proceeding to checkout.
              </p>
            )}

            <Link
              href="/checkout"
              className={`w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white py-3.5 text-sm font-semibold transition-colors ${
                cart.hasStockIssues || cart.hasUnpricedItems ? "pointer-events-none opacity-50" : ""
              }`}
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              onClick={handleCartWhatsApp}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#344B35]/30 text-[#344B35] hover:bg-[#F3EBDD] py-3 text-sm font-medium transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#B28A42]" />
              Enquire Cart on WhatsApp
            </button>

            <Link href="/shop" className="block text-center text-xs font-semibold text-[#66734B] hover:text-[#344B35] pt-1">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
