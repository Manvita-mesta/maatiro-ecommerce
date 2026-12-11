"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Package, Eye } from "lucide-react";
import { Product } from "@/types";
import { resolveAssetUrl } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, isInWishlist } = useStore();
  const primaryImage = product.images.find((i) => i.isPrimary)?.imageUrl || product.images[0]?.imageUrl;
  const activeVariants = product.variants.filter((v) => v.isActive);
  const defaultVariant = activeVariants.find((v) => v.isDefault) || activeVariants[0];
  const wished = isInWishlist(product.id);

  const effectivePrice = defaultVariant?.discountedPrice ?? defaultVariant?.price;
  const originalPrice = defaultVariant?.discountedPrice && defaultVariant?.price ? defaultVariant.price : null;
  const hasPrice = typeof effectivePrice === "number" && effectivePrice > 0;
  const inStock = defaultVariant ? defaultVariant.stockQuantity > 0 : false;

  const packInfo = defaultVariant
    ? [
        defaultVariant.packagingTypeName,
        defaultVariant.packSizeLabel,
        defaultVariant.weightOrVolume,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <div className="group bg-white rounded-2xl border border-[#A8B49A]/25 overflow-hidden botanical-shadow botanical-card-hover flex flex-col">
      {/* Product Photo */}
      <div className="relative aspect-[4/3] bg-[#F3EBDD] overflow-hidden">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          <img
            src={resolveAssetUrl(primaryImage)}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Wishlist Icon */}
        <button
          onClick={() => toggleWishlist(product.id, defaultVariant?.id)}
          className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md transition-colors shadow-sm ${
            wished
              ? "bg-[#344B35] text-[#B28A42]"
              : "bg-white/90 text-[#344B35] hover:bg-[#344B35] hover:text-white"
          }`}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-4 h-4 ${wished ? "fill-current" : ""}`} />
        </button>

        {/* Packaging Badge */}
        {defaultVariant && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F4E9]/95 text-[#344B35] text-[11px] font-medium border border-[#A8B49A]/40">
            <Package className="w-3 h-3 text-[#B28A42]" />
            {defaultVariant.packagingTypeName}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#66734B] font-medium mb-1">
            {product.categoryName}
          </p>
          <Link href={`/products/${product.slug}`}>
            <h3 className="font-serif text-xl font-semibold text-[#344B35] group-hover:text-[#B28A42] transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>
          {packInfo && (
            <p className="text-xs text-[#79583D] mt-1 line-clamp-1">{packInfo}</p>
          )}
        </div>

        <div className="space-y-3">
          {/* Price Row */}
          <div className="flex items-baseline justify-between gap-2">
            {hasPrice ? (
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-semibold text-[#344B35]">
                  ₹{effectivePrice!.toFixed(2)}
                </span>
                {originalPrice && originalPrice > effectivePrice! && (
                  <span className="text-xs line-through text-[#A8B49A]">
                    ₹{originalPrice.toFixed(2)}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs font-medium text-[#79583D] bg-[#F3EBDD] px-2.5 py-1 rounded-md">
                Price configurable in Admin
              </span>
            )}
            {activeVariants.length > 1 && (
              <span className="text-[11px] text-[#66734B]">{activeVariants.length} pack options</span>
            )}
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => defaultVariant && addToCart(defaultVariant.id, 1)}
              disabled={!defaultVariant || !inStock || !hasPrice}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold bg-[#344B35] text-[#F8F4E9] hover:bg-[#66734B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              title={!hasPrice ? "Set price & stock in Admin to enable cart" : !inStock ? "Out of stock" : "Add to Cart"}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {inStock ? "Add to Cart" : "Out of Stock"}
            </button>

            <Link
              href={`/products/${product.slug}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold border border-[#344B35]/30 text-[#344B35] hover:bg-[#F3EBDD] transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              View Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
