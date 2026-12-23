"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Package, Zap } from "lucide-react";
import { Product } from "@/types";
import { resolveAssetUrl } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const { addToCart, buyNow, toggleWishlist, isInWishlist } = useStore();
  const activeVariants = product.variants.filter((v) => v.isActive);
  const initialVariant = activeVariants.find((v) => v.isDefault) || activeVariants[0];

  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(initialVariant?.id);
  const [adding, setAdding] = useState(false);
  const [buying, setBuying] = useState(false);

  const selectedVariant = activeVariants.find((v) => v.id === selectedVariantId) || initialVariant;
  const primaryImage =
    selectedVariant?.packagingImageUrl ||
    product.images.find((i) => i.isPrimary)?.imageUrl ||
    product.images[0]?.imageUrl;

  const wished = isInWishlist(product.id);
  const effectivePrice = selectedVariant?.discountedPrice ?? selectedVariant?.price;
  const originalPrice =
    selectedVariant?.discountedPrice && selectedVariant?.price && selectedVariant.price > selectedVariant.discountedPrice
      ? selectedVariant.price
      : null;
  const discountPct =
    originalPrice && effectivePrice && originalPrice > effectivePrice
      ? Math.round(((originalPrice - effectivePrice) / originalPrice) * 100)
      : 0;
  const hasPrice = typeof effectivePrice === "number" && effectivePrice > 0;
  const inStock = selectedVariant ? selectedVariant.stockQuantity > 0 : false;

  const handleAddToCart = async () => {
    if (!selectedVariant || adding) return;
    setAdding(true);
    await addToCart(selectedVariant.id, 1);
    setAdding(false);
  };

  const handleBuyNow = async () => {
    if (!selectedVariant || buying) return;
    setBuying(true);
    const ok = await buyNow(selectedVariant.id, 1);
    setBuying(false);
    if (ok) router.push("/checkout?mode=buy-now");
  };

  const productHref = selectedVariant
    ? `/products/${product.slug}?variant=${encodeURIComponent(selectedVariant.id)}`
    : `/products/${product.slug}`;

  const handleCardNavigate = () => {
    router.push(productHref);
  };

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={handleCardNavigate}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleCardNavigate();
        }
      }}
      className="group cursor-pointer bg-white rounded-2xl border border-[#A8B49A]/25 overflow-hidden botanical-shadow botanical-card-hover flex flex-col min-w-0"
    >
      {/* Product Photo */}
      <div className="relative aspect-square bg-[#F3EBDD] overflow-hidden">
        <Link href={productHref} onClick={(e) => e.stopPropagation()} className="block w-full h-full">
          <img
            src={resolveAssetUrl(primaryImage)}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Discount Badge */}
        {discountPct > 0 && (
          <span className="absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-[#344B35] text-[#F8F4E9] text-[10px] sm:text-[11px] font-semibold tracking-wide shadow-sm">
            {discountPct}% OFF
          </span>
        )}

        {/* Wishlist Icon */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id, selectedVariant?.id);
          }}
          className={`absolute top-2 right-2 sm:top-3 sm:right-3 p-1.5 sm:p-2 rounded-full backdrop-blur-md transition-colors shadow-sm ${
            wished
              ? "bg-[#344B35] text-[#B28A42]"
              : "bg-white/90 text-[#344B35] hover:bg-[#344B35] hover:text-white"
          }`}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${wished ? "fill-current" : ""}`} />
        </button>

        {/* Packaging Badge */}
        {selectedVariant && (
          <span className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-[#F8F4E9]/95 text-[#344B35] text-[10px] sm:text-[11px] font-medium border border-[#A8B49A]/40 max-w-[85%] truncate">
            <Package className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#B28A42] shrink-0" />
            <span className="truncate">{selectedVariant.packagingTypeName}</span>
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3 min-w-0">
        <div className="min-w-0">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-[#66734B] font-medium truncate">
            {product.categoryName}
          </p>
          <Link href={productHref} onClick={(e) => e.stopPropagation()}>
            <h3 className="font-serif text-sm sm:text-lg font-semibold text-[#344B35] group-hover:text-[#B28A42] transition-colors line-clamp-1 mt-0.5">
              {product.name}
            </h3>
          </Link>
          {product.shortDescription && (
            <p className="hidden sm:line-clamp-2 text-xs text-[#66734B] mt-1 leading-relaxed">
              {product.shortDescription}
            </p>
          )}

          {/* Compact Variant Quick-Select Pills */}
          {activeVariants.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
              {activeVariants.slice(0, 3).map((v) => {
                const isSelected = selectedVariant?.id === v.id;
                const label = v.weightOrVolume || v.packSizeLabel || v.variantName;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedVariantId(v.id);
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-medium border transition-colors truncate max-w-[95px] ${
                      isSelected
                        ? "bg-[#344B35] text-[#F8F4E9] border-[#344B35]"
                        : "bg-[#F8F4E9] text-[#344B35] border-[#A8B49A]/40 hover:border-[#344B35]"
                    }`}
                    title={v.variantName}
                  >
                    {label}
                  </button>
                );
              })}
              {activeVariants.length > 3 && (
                <Link
                  href={productHref}
                  className="text-[10px] text-[#66734B] hover:text-[#344B35] font-medium px-1"
                >
                  +{activeVariants.length - 3}
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2 sm:space-y-2.5 pt-1 min-w-0">
          {/* Price & Stock Row */}
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            {hasPrice ? (
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm sm:text-lg font-semibold text-[#344B35]">
                  ₹{effectivePrice!.toFixed(2)}
                </span>
                {originalPrice && (
                  <span className="text-[11px] sm:text-xs line-through text-[#A8B49A]">
                    ₹{originalPrice.toFixed(2)}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-[10px] sm:text-xs font-medium text-[#79583D] bg-[#F3EBDD] px-2 py-0.5 rounded-md">
                Price in Admin
              </span>
            )}
            <span
              className={`text-[10px] sm:text-[11px] font-medium ${
                !hasPrice ? "text-[#79583D]" : inStock ? "text-[#66734B]" : "text-red-700"
              }`}
            >
              {!hasPrice ? "" : inStock ? "In Stock" : "Out of Stock"}
            </span>
          </div>

          {/* Actions: Add to Cart + Buy Now */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleAddToCart();
              }}
              disabled={!selectedVariant || !inStock || !hasPrice || adding}
              className="inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] sm:text-xs font-semibold bg-[#344B35] text-[#F8F4E9] hover:bg-[#66734B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              title={!hasPrice ? "Set price & stock in Admin to enable cart" : !inStock ? "Out of stock" : "Add to Cart"}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>{adding ? "Adding..." : !hasPrice || inStock ? "Add to Cart" : "Out of Stock"}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleBuyNow();
              }}
              disabled={!selectedVariant || !inStock || !hasPrice || buying}
              className="inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] sm:text-xs font-semibold border border-[#344B35]/35 bg-[#F8F4E9] text-[#344B35] hover:bg-[#B28A42] hover:text-white hover:border-[#B28A42] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              title={!hasPrice ? "Set price & stock in Admin to enable Buy Now" : !inStock ? "Out of stock" : "Buy Now"}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>{buying ? "Loading..." : "Buy Now"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
