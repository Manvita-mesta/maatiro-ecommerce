"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Trash2, ArrowRight, Zap } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { resolveAssetUrl } from "@/lib/api";

export default function WishlistPage() {
  const router = useRouter();
  const { wishlist, moveWishlistToCart, removeWishlistItem, buyNow } = useStore();

  const handleBuyNow = async (variantId?: string | null) => {
    if (!variantId) return;
    const ok = await buyNow(variantId, 1);
    if (ok) router.push("/checkout?mode=buy-now");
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

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
        {wishlist.map((item) => {
          const price = item.discountedPrice ?? item.price;
          const originalPrice =
            item.discountedPrice && item.price && item.price > item.discountedPrice ? item.price : null;
          const hasPrice = typeof price === "number" && price > 0;
          return (
            <div
              key={item.id}
              role="link"
              tabIndex={0}
              onClick={() => router.push(`/products/${item.productSlug}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  router.push(`/products/${item.productSlug}`);
                }
              }}
              className="cursor-pointer bg-white rounded-2xl border border-[#A8B49A]/30 overflow-hidden botanical-shadow flex flex-col min-w-0"
            >
              <div className="relative aspect-square bg-[#F3EBDD] overflow-hidden">
                <Link href={`/products/${item.productSlug}`} onClick={(e) => e.stopPropagation()} className="block w-full h-full">
                  <img src={resolveAssetUrl(item.imageUrl)} alt={item.productName} className="w-full h-full object-cover" />
                </Link>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeWishlistItem(item.id);
                  }}
                  className="absolute top-2 right-2 p-1.5 sm:p-2 rounded-full bg-white/90 text-[#79583D] hover:text-red-700 shadow-sm"
                  aria-label="Remove from wishlist"
                >
                  <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>

              <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3 min-w-0">
                <div className="min-w-0">
                  <Link href={`/products/${item.productSlug}`} onClick={(e) => e.stopPropagation()} className="font-serif text-sm sm:text-lg font-semibold text-[#344B35] hover:text-[#B28A42] line-clamp-1">
                    {item.productName}
                  </Link>
                  {item.variantName && (
                    <p className="text-[11px] text-[#66734B] mt-0.5 line-clamp-1">
                      {item.variantName} {item.packagingTypeName ? `· ${item.packagingTypeName}` : ""}
                    </p>
                  )}
                  <div className="flex items-baseline gap-1.5 mt-1.5 flex-wrap">
                    {hasPrice ? (
                      <>
                        <span className="text-sm sm:text-base font-semibold text-[#344B35]">₹{price!.toFixed(2)}</span>
                        {originalPrice && (
                          <span className="text-xs line-through text-[#A8B49A]">₹{originalPrice.toFixed(2)}</span>
                        )}
                      </>
                    ) : (
                      <span className="text-[11px] text-[#79583D]">Price configurable in Admin</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveWishlistToCart(item.id);
                    }}
                    disabled={!item.inStock || !hasPrice}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#344B35] hover:bg-[#66734B] text-white py-2 px-2.5 text-[11px] sm:text-xs font-semibold disabled:opacity-45 transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                    <span>Move to Cart</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBuyNow(item.productVariantId);
                    }}
                    disabled={!item.inStock || !hasPrice || !item.productVariantId}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#344B35]/35 bg-[#F8F4E9] text-[#344B35] hover:bg-[#B28A42] hover:text-white hover:border-[#B28A42] py-2 px-2.5 text-[11px] sm:text-xs font-semibold disabled:opacity-45 transition-colors"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>Buy Now</span>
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
