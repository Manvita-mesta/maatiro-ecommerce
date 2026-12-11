"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiFetch, resolveAssetUrl } from "@/lib/api";

export default function WishlistPage() {
  const { wishlist, moveWishlistToCart, refreshWishlist, showToast } = useStore();

  const handleRemove = async (itemId: string) => {
    try {
      await apiFetch(`/api/wishlist/items/${itemId}`, { method: "DELETE" });
      await refreshWishlist();
      showToast("Removed from wishlist.", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not remove item.", "error");
    }
  };

  if (wishlist.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-[#F3EBDD] mx-auto flex items-center justify-center text-[#B28A42]">
          <Heart className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-[#344B35]">Your Wishlist is Empty</h1>
        <p className="text-sm text-[#66734B]">Save your favourite herbal soaps and natural products here.</p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white px-7 py-3.5 text-sm font-semibold transition-colors"
        >
          Browse Collection <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35] mb-8">
        My Wishlist ({wishlist.length})
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {wishlist.map((item) => {
          const price = item.discountedPrice ?? item.price;
          const hasPrice = typeof price === "number" && price > 0;
          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#A8B49A]/30 overflow-hidden botanical-shadow flex flex-col"
            >
              <Link href={`/products/${item.productSlug}`} className="aspect-[4/3] bg-[#F3EBDD] overflow-hidden">
                <img src={resolveAssetUrl(item.imageUrl)} alt={item.productName} className="w-full h-full object-cover" />
              </Link>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <Link href={`/products/${item.productSlug}`} className="font-serif text-xl font-semibold text-[#344B35]">
                    {item.productName}
                  </Link>
                  {item.variantName && (
                    <p className="text-xs text-[#66734B] mt-1">
                      {item.variantName} {item.packagingTypeName ? `· ${item.packagingTypeName}` : ""}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-[#344B35] mt-2">
                    {hasPrice ? `₹${price!.toFixed(2)}` : "Price configurable in Admin"}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => moveWishlistToCart(item.id)}
                    disabled={!item.inStock || !hasPrice}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#344B35] hover:bg-[#66734B] text-white py-2.5 text-xs font-semibold disabled:opacity-45 transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Move to Cart
                  </button>
                  <button
                    onClick={() => handleRemove(item.id)}
                    className="p-2.5 rounded-xl border border-[#A8B49A]/40 text-[#79583D] hover:bg-[#F3EBDD]"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
