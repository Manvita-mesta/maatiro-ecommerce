"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Heart,
  ShoppingBag,
  MessageCircle,
  Package,
  Star,
  Check,
  ArrowLeft,
  Minus,
  Plus,
  Zap,
  Share2,
  Truck,
} from "lucide-react";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { buildProductEnquiryMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { PagedResult, Product, ProductVariant, Review } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";

function ProductDetailsContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedVariantId = searchParams.get("variant");
  const { addToCart, buyNow, toggleWishlist, isInWishlist, storeSettings, shippingSettings, user, showToast } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (user?.fullName && !reviewAuthor) setReviewAuthor(user.fullName);
  }, [user, reviewAuthor]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [prod, rel] = await Promise.all([
          apiFetch<Product>(`/api/catalog/products/${slug}`),
          apiFetch<Product[]>(`/api/catalog/products/${slug}/related?count=4`),
        ]);
        if (!active) return;
        setProduct(prod);
        setRelated(rel);
        const excludeIds = rel.map((r) => r.id).join(",");
        let sug = await apiFetch<Product[]>(
          `/api/catalog/products/${slug}/suggestions?count=4${excludeIds ? `&excludeIds=${encodeURIComponent(excludeIds)}` : ""}`
        ).catch(() => []);
        if (sug.length === 0) {
          const fallback = await apiFetch<PagedResult<Product>>("/api/catalog/products?pageSize=12").catch(() => null);
          if (fallback?.items?.length) {
            const excludedSet = new Set([prod.id, ...rel.map((r) => r.id)]);
            const filtered = fallback.items.filter((item) => !excludedSet.has(item.id));
            sug = (filtered.length > 0 ? filtered : fallback.items.filter((item) => item.id !== prod.id)).slice(0, 4);
          }
        }
        if (active) setSuggestions(sug);
        const activeVars = prod.variants.filter((v) => v.isActive);
        const matchedVariant =
          (requestedVariantId ? activeVars.find((v) => v.id === requestedVariantId) : undefined) ||
          activeVars.find((v) => v.isDefault) ||
          activeVars[0] ||
          null;
        setSelectedVariant(matchedVariant);
        const prim = prod.images.find((i) => i.isPrimary)?.imageUrl || prod.images[0]?.imageUrl || "";
        setSelectedImage(matchedVariant?.packagingImageUrl || prim);

        // Track recently viewed
        try {
          const raw = localStorage.getItem("maatiro_recently_viewed");
          const prev: Product[] = raw ? JSON.parse(raw) : [];
          const next = [prod, ...prev.filter((p) => p.id !== prod.id)].slice(0, 6);
          localStorage.setItem("maatiro_recently_viewed", JSON.stringify(next));
        } catch {
          // ignore
        }

        const revs = await apiFetch<Review[]>(`/api/catalog/products/${prod.id}/reviews`);
        if (active) setReviews(revs);
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug, requestedVariantId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="aspect-square rounded-3xl bg-white/70 animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 bg-white/70 rounded animate-pulse" />
            <div className="h-24 w-full bg-white/70 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#344B35]">Product Not Found</h1>
        <p className="text-sm text-[#66734B]">
          This product could not be loaded or the backend API is currently unreachable.
        </p>
        <Link href="/shop" className="inline-block rounded-full bg-[#344B35] text-white px-6 py-3 text-sm font-semibold">
          Back to Shop
        </Link>
      </div>
    );
  }

  const activeVariants = product.variants.filter((v) => v.isActive);
  const galleryImages = [
    ...product.images.map((img) => ({ key: img.id, url: img.imageUrl, alt: img.altText || product.name })),
    ...activeVariants
      .filter((v) => v.packagingImageUrl && !product.images.some((img) => img.imageUrl === v.packagingImageUrl))
      .filter((v, idx, arr) => arr.findIndex((other) => other.packagingImageUrl === v.packagingImageUrl) === idx)
      .map((v) => ({ key: `var-${v.id}`, url: v.packagingImageUrl!, alt: `${product.name} — ${v.variantName}` })),
  ];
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
  const stockQty = selectedVariant?.stockQuantity ?? 0;
  const inStock = stockQty > 0;

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    const safeQty = Math.min(Math.max(1, quantity), Math.max(1, stockQty));
    await addToCart(selectedVariant.id, safeQty);
  };

  const handleBuyNow = async () => {
    if (!selectedVariant) return;
    const safeQty = Math.min(Math.max(1, quantity), Math.max(1, stockQty));
    const ok = await buyNow(selectedVariant.id, safeQty);
    if (ok) router.push("/checkout?mode=buy-now");
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, text: product.shortDescription || product.name, url: shareUrl });
      } else if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Product link copied!", "success");
      }
    } catch {
      // ignore user share cancel
    }
  };

  const handleWhatsAppEnquiry = () => {
    const msg = buildProductEnquiryMessage(product, selectedVariant || undefined);
    const url = buildWhatsAppUrl(storeSettings.whatsAppNumber, msg);
    if (!url) {
      showToast("WhatsApp Business number is not yet configured in Store Settings.", "info");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await apiFetch(`/api/catalog/products/${product.id}/reviews`, {
        method: "POST",
        body: JSON.stringify({
          authorName: reviewAuthor,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      showToast("Review submitted! It will appear after admin approval.", "success");
      setReviewTitle("");
      setReviewComment("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not submit review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Link href="/shop" className="inline-flex items-center gap-1.5 text-sm text-[#66734B] hover:text-[#344B35] mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Collection
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6 min-w-0 space-y-4">
          <div className="relative aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-white border border-[#A8B49A]/30 botanical-shadow">
            <img
              src={resolveAssetUrl(selectedImage || product.images[0]?.imageUrl)}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {discountPct > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#344B35] text-[#F8F4E9] text-xs font-semibold shadow-sm">
                Save {discountPct}%
              </span>
            )}
          </div>
          {galleryImages.length > 1 && (
            <div className="flex flex-wrap gap-2.5 sm:gap-3">
              {galleryImages.map((img) => (
                <button
                  key={img.key}
                  type="button"
                  onClick={() => setSelectedImage(img.url)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all ${
                    selectedImage === img.url ? "border-[#344B35]" : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <img src={resolveAssetUrl(img.url)} alt={img.alt} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 min-w-0 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">
              {product.categoryName}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35] mt-1">
              {product.name}
            </h1>
            {product.reviewCount > 0 && (
              <div className="flex items-center gap-2 mt-2 text-sm text-[#66734B]">
                <span className="inline-flex items-center gap-1 text-[#B28A42] font-semibold">
                  <Star className="w-4 h-4 fill-current" /> {product.averageRating}
                </span>
                <span>({product.reviewCount} verified reviews)</span>
              </div>
            )}
          </div>

          {/* Price & Stock Status */}
          <div className="py-3 border-y border-[#A8B49A]/25 flex flex-wrap items-center justify-between gap-4">
            {hasPrice ? (
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-semibold text-[#344B35]">₹{effectivePrice!.toFixed(2)}</span>
                {originalPrice && (
                  <span className="text-base line-through text-[#A8B49A]">₹{originalPrice.toFixed(2)}</span>
                )}
                {discountPct > 0 && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EBDD] text-[#B28A42]">
                    {discountPct}% OFF
                  </span>
                )}
              </div>
            ) : (
              <div className="text-sm font-medium text-[#79583D] bg-[#F3EBDD] px-4 py-2 rounded-xl">
                Pricing awaits Admin configuration — enquire via WhatsApp for current rates.
              </div>
            )}
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full font-semibold ${
                  inStock ? "bg-[#F3EBDD] text-[#344B35]" : "bg-red-50 text-red-700"
                }`}
              >
                {inStock ? (stockQty <= 5 ? `Only ${stockQty} left` : `In Stock (${stockQty})`) : "Out of Stock"}
              </span>
              {selectedVariant && <span className="text-[#66734B]">SKU: {selectedVariant.sku}</span>}
            </div>
          </div>

          {/* Description */}
          <p className="text-sm sm:text-base text-[#66734B] leading-relaxed">
            {product.description || product.shortDescription}
          </p>

          {/* Variant & Packaging Selector */}
          {activeVariants.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-wider font-semibold text-[#344B35]">
                Select Pack Size & Packaging
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeVariants.map((variant) => {
                  const isSelected = selectedVariant?.id === variant.id;
                  const vPrice = variant.discountedPrice ?? variant.price;
                  return (
                    <button
                      key={variant.id}
                      onClick={() => {
                        setSelectedVariant(variant);
                        setQuantity(1);
                        if (variant.packagingImageUrl) setSelectedImage(variant.packagingImageUrl);
                      }}
                      className={`text-left rounded-2xl p-3.5 border transition-all ${
                        isSelected
                          ? "bg-[#344B35] text-[#F8F4E9] border-[#344B35] shadow-md"
                          : "bg-white text-[#344B35] border-[#A8B49A]/40 hover:border-[#344B35]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{variant.variantName}</span>
                        {isSelected && <Check className="w-4 h-4 text-[#B28A42]" />}
                      </div>
                      <p className={`text-xs mt-1 ${isSelected ? "text-[#F3EBDD]/85" : "text-[#66734B]"}`}>
                        <Package className="w-3 h-3 inline mr-1" />
                        {variant.packagingTypeName}
                        {variant.packSizeLabel ? ` · ${variant.packSizeLabel}` : ""}
                        {variant.weightOrVolume ? ` · ${variant.weightOrVolume}` : ""}
                      </p>
                      <p className={`text-xs mt-1 font-medium ${isSelected ? "text-[#B28A42]" : "text-[#79583D]"}`}>
                        {vPrice && vPrice > 0 ? `₹${vPrice.toFixed(2)}` : "Price configurable"} ·{" "}
                        {variant.stockQuantity > 0 ? `${variant.stockQuantity} in stock` : "Out of stock"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Packaging Details Highlight */}
          {selectedVariant && (
            <div className="rounded-2xl bg-[#F3EBDD] p-4 border border-[#A8B49A]/30 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <p className="text-[#66734B]">Packaging</p>
                <p className="font-semibold text-[#344B35]">{selectedVariant.packagingTypeName}</p>
              </div>
              <div>
                <p className="text-[#66734B]">Items Included</p>
                <p className="font-semibold text-[#344B35]">
                  {selectedVariant.numberOfItems} {selectedVariant.numberOfItems === 1 ? "Unit" : "Units"}
                </p>
              </div>
              <div>
                <p className="text-[#66734B]">Weight / Volume</p>
                <p className="font-semibold text-[#344B35]">
                  {selectedVariant.weightOrVolume || "Configurable"}
                </p>
              </div>
              <div>
                <p className="text-[#66734B]">Availability</p>
                <p className={`font-semibold ${inStock ? "text-[#344B35]" : "text-[#79583D]"}`}>
                  {inStock ? `${stockQty} Available` : "Out of Stock"}
                </p>
              </div>
            </div>
          )}

          {/* Quantity & Action Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="inline-flex items-center self-start rounded-full border border-[#A8B49A]/50 bg-white px-2 py-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 text-[#344B35] hover:text-[#B28A42]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, stockQty), q + 1))}
                  className="p-2 text-[#344B35] hover:text-[#B28A42]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-1 sm:gap-3">
                <button
                  onClick={handleAddToCart}
                  disabled={!selectedVariant || !inStock || !hasPrice}
                  className="sm:flex-1 inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-[#F8F4E9] px-4 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>Add to Cart</span>
                </button>

                <button
                  onClick={handleBuyNow}
                  disabled={!selectedVariant || !inStock || !hasPrice}
                  className="sm:flex-1 inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#B28A42] hover:bg-[#79583D] text-white px-4 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                >
                  <Zap className="w-4 h-4 shrink-0" />
                  <span>Buy Now</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id, selectedVariant?.id)}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-[#344B35]/30 bg-white hover:bg-[#F3EBDD] text-[#344B35] px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors"
              >
                <Heart className={`w-4 h-4 shrink-0 ${wished ? "fill-[#B28A42] text-[#B28A42]" : ""}`} />
                <span className="truncate">{wished ? "Wishlisted" : "Wishlist"}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-[#344B35]/30 bg-white hover:bg-[#F3EBDD] text-[#344B35] px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors"
              >
                <Share2 className="w-4 h-4 text-[#B28A42] shrink-0" />
                <span>Share</span>
              </button>

              <button
                type="button"
                onClick={handleWhatsAppEnquiry}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-[#344B35]/30 bg-white hover:bg-[#F3EBDD] text-[#344B35] px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#B28A42] shrink-0" />
                <span>WhatsApp</span>
              </button>
            </div>

            {shippingSettings.estimatedDeliveryDays && (
              <p className="text-xs text-[#66734B] flex items-center gap-2 pt-1">
                <Truck className="w-4 h-4 text-[#B28A42]" />
                Estimated Delivery: <span className="font-semibold text-[#344B35]">{shippingSettings.estimatedDeliveryDays}</span>
              </p>
            )}
          </div>

          {/* Benefits, Usage, Ingredients & Specifications */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#A8B49A]/25 text-sm">
            {(product.shortDescription || product.usageInstructions) && (
              <div className="rounded-2xl bg-white p-4 border border-[#A8B49A]/25 space-y-2">
                <h3 className="font-serif text-lg font-semibold text-[#344B35]">Benefits &amp; Usage</h3>
                {product.shortDescription && (
                  <p className="text-xs sm:text-sm text-[#66734B] leading-relaxed">{product.shortDescription}</p>
                )}
                {product.usageInstructions && (
                  <p className="text-xs sm:text-sm text-[#66734B] leading-relaxed">{product.usageInstructions}</p>
                )}
              </div>
            )}
            {(product.ingredients || product.additionalInfo) && (
              <div className="rounded-2xl bg-white p-4 border border-[#A8B49A]/25 space-y-2">
                <h3 className="font-serif text-lg font-semibold text-[#344B35]">Specifications &amp; Ingredients</h3>
                {product.ingredients && (
                  <p className="text-xs sm:text-sm text-[#66734B] leading-relaxed">
                    <strong className="text-[#344B35]">Ingredients:</strong> {product.ingredients}
                  </p>
                )}
                {product.additionalInfo && (
                  <p className="text-xs sm:text-sm text-[#66734B] leading-relaxed">{product.additionalInfo}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="mt-16 pt-12 border-t border-[#A8B49A]/30 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-[#344B35]">Customer Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#66734B] bg-white rounded-2xl p-6 border border-[#A8B49A]/25">
              No approved reviews yet for {product.name}. Be the first to share your experience.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white rounded-2xl p-5 border border-[#A8B49A]/25 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-[#344B35]">{rev.authorName}</p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B28A42]">
                      <Star className="w-3.5 h-3.5 fill-current" /> {rev.rating}/5
                    </span>
                  </div>
                  {rev.title && <p className="font-serif text-base font-semibold text-[#344B35]">{rev.title}</p>}
                  <p className="text-sm text-[#66734B]">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={handleReviewSubmit} className="bg-white rounded-2xl p-6 border border-[#A8B49A]/30 space-y-4 botanical-shadow">
            <h3 className="font-serif text-xl font-semibold text-[#344B35]">Write a Review</h3>
            <input
              type="text"
              required
              placeholder="Your Name"
              value={reviewAuthor}
              onChange={(e) => setReviewAuthor(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/40 bg-[#F8F4E9] px-4 py-2.5 text-sm outline-none"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#66734B]">Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className={star <= reviewRating ? "text-[#B28A42]" : "text-[#A8B49A]/50"}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Review Title (optional)"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/40 bg-[#F8F4E9] px-4 py-2.5 text-sm outline-none"
            />
            <textarea
              required
              rows={3}
              placeholder="Share your experience..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/40 bg-[#F8F4E9] px-4 py-2.5 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full rounded-full bg-[#344B35] hover:bg-[#66734B] text-white py-3 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submittingReview ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        </div>
      </section>

      {/* YOU MAY ALSO LIKE */}
      {suggestions.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#A8B49A]/30">
          <div className="mb-6">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">Curated For You</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#344B35] mt-1">
              YOU MAY ALSO LIKE
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {suggestions.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* RELATED PRODUCTS */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#A8B49A]/30">
          <div className="mb-6">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">From Similar Botanicals</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#344B35] mt-1">
              RELATED PRODUCTS
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="aspect-square rounded-3xl bg-white/70 animate-pulse" />
            <div className="space-y-4">
              <div className="h-8 w-2/3 bg-white/70 rounded animate-pulse" />
              <div className="h-24 w-full bg-white/70 rounded animate-pulse" />
            </div>
          </div>
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}
