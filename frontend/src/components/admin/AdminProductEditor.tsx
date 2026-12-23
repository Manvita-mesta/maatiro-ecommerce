"use client";

import React, { useState } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { Category, PackagingType, Product } from "@/types";

interface Props {
  product: Product | null;
  categories: Category[];
  packagingTypes: PackagingType[];
  onClose: () => void;
  onSaved: () => void;
}

export function AdminProductEditor({ product, categories, packagingTypes, onClose, onSaved }: Props) {
  const { showToast } = useStore();
  const [name, setName] = useState(product?.name || "");
  const [slug, setSlug] = useState(product?.slug || "");
  const [categoryId, setCategoryId] = useState(product?.categoryId || categories[0]?.id || "");
  const [shortDescription, setShortDescription] = useState(product?.shortDescription || "");
  const [description, setDescription] = useState(product?.description || "");
  const [ingredients, setIngredients] = useState(product?.ingredients || "");
  const [usageInstructions, setUsageInstructions] = useState(product?.usageInstructions || "");
  const [additionalInfo, setAdditionalInfo] = useState(product?.additionalInfo || "");
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);

  const [images, setImages] = useState(
    product?.images?.length
      ? product.images.map((i) => ({ ...i }))
      : [{ id: "", imageUrl: "/images/products/lemon-soap.jpg", altText: "", imageType: "Product", displayOrder: 1, isPrimary: true }]
  );

  const [variants, setVariants] = useState(
    product?.variants?.length
      ? product.variants.map((v) => ({
          id: v.id,
          packagingTypeId: v.packagingTypeId,
          variantName: v.variantName,
          packSizeLabel: v.packSizeLabel || "",
          weightOrVolume: v.weightOrVolume || "",
          unitsPerPack: v.unitsPerPack,
          numberOfItems: v.numberOfItems,
          price: v.price ?? "",
          discountedPrice: v.discountedPrice ?? "",
          sku: v.sku,
          packagingImageUrl: v.packagingImageUrl || "",
          isDefault: v.isDefault,
          isActive: v.isActive,
          stockQuantity: v.stockQuantity,
          lowStockThreshold: 5,
        }))
      : [
          {
            id: "",
            packagingTypeId: packagingTypes[0]?.id || "",
            variantName: "Single Pack",
            packSizeLabel: "1 Unit",
            weightOrVolume: "",
            unitsPerPack: 1,
            numberOfItems: 1,
            price: "" as number | string,
            discountedPrice: "" as number | string,
            sku: "",
            packagingImageUrl: "",
            isDefault: true,
            isActive: true,
            stockQuantity: 0,
            lowStockThreshold: 5,
          },
        ]
  );

  const [saving, setSaving] = useState(false);

  const handleImageUpload = async (file: File, index: number) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await apiFetch<{ url: string }>("/api/admin/upload-image", {
        method: "POST",
        body: fd,
      });
      setImages((prev) => prev.map((img, i) => (i === index ? { ...img, imageUrl: res.url } : img)));
      showToast("Image uploaded.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Image upload failed.", "error");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        categoryId,
        name,
        slug: slug || null,
        shortDescription: shortDescription || null,
        description: description || null,
        ingredients: ingredients || null,
        usageInstructions: usageInstructions || null,
        additionalInfo: additionalInfo || null,
        isFeatured,
        isActive,
        images: images.map((img, idx) => ({
          id: img.id || null,
          imageUrl: img.imageUrl,
          altText: img.altText || name,
          imageType: img.imageType || "Product",
          displayOrder: idx + 1,
          isPrimary: img.isPrimary,
        })),
        variants: variants.map((v) => ({
          id: v.id || null,
          packagingTypeId: v.packagingTypeId,
          variantName: v.variantName,
          packSizeLabel: v.packSizeLabel || null,
          weightOrVolume: v.weightOrVolume || null,
          unitsPerPack: Number(v.unitsPerPack) || 1,
          numberOfItems: Number(v.numberOfItems) || 1,
          price: v.price === "" ? null : Number(v.price),
          discountedPrice: v.discountedPrice === "" ? null : Number(v.discountedPrice),
          sku: v.sku,
          packagingImageUrl: v.packagingImageUrl || null,
          isDefault: v.isDefault,
          isActive: v.isActive,
          stockQuantity: Number(v.stockQuantity) || 0,
          lowStockThreshold: Number(v.lowStockThreshold) || 5,
        })),
      };

      if (product) {
        await apiFetch(`/api/admin/products/${product.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        showToast("Product updated successfully.", "success");
      } else {
        await apiFetch("/api/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast("Product created successfully.", "success");
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save product.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#F8F4E9] rounded-3xl max-w-4xl w-full p-4 sm:p-8 my-4 sm:my-8 border border-[#A8B49A]/40 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-[#A8B49A]/30 pb-4">
          <h2 className="font-serif text-2xl font-semibold text-[#344B35]">
            {product ? `Edit: ${product.name}` : "Add New Product"}
          </h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-[#F3EBDD]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-5 rounded-2xl border border-[#A8B49A]/25">
            <div>
              <label className="block text-xs font-semibold text-[#344B35] mb-1">Product Name *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344B35] mb-1">Category *</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm">
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344B35] mb-1">URL Slug</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated-if-empty" className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            </div>
            <div className="flex items-center gap-6 pt-5">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="accent-[#344B35]" />
                Featured Product
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-[#344B35]" />
                Active (Published)
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#344B35] mb-1">Short Description</label>
              <input value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#344B35] mb-1">Full Description</label>
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344B35] mb-1">Ingredients</label>
              <input value={ingredients} onChange={(e) => setIngredients(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344B35] mb-1">Usage Instructions</label>
              <input value={usageInstructions} onChange={(e) => setUsageInstructions(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#344B35] mb-1">Additional Info</label>
              <input value={additionalInfo} onChange={(e) => setAdditionalInfo(e.target.value)} className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-3 py-2.5 text-sm" />
            </div>
          </div>

          {/* Product Images */}
          <div className="bg-white p-5 rounded-2xl border border-[#A8B49A]/25 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-[#344B35]">Product Images</h3>
              <button
                type="button"
                onClick={() =>
                  setImages((prev) => [
                    ...prev,
                    { id: "", imageUrl: "", altText: name, imageType: "Gallery", displayOrder: prev.length + 1, isPrimary: false },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#344B35] bg-[#F3EBDD] px-3 py-1.5 rounded-full"
              >
                <Plus className="w-3.5 h-3.5" /> Add Image
              </button>
            </div>
            {images.map((img, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-[#F8F4E9]">
                {img.imageUrl && (
                  <img src={resolveAssetUrl(img.imageUrl)} alt="" className="w-12 h-12 rounded-lg object-cover" />
                )}
                <input
                  required
                  value={img.imageUrl}
                  onChange={(e) => setImages((prev) => prev.map((x, i) => (i === idx ? { ...x, imageUrl: e.target.value } : x)))}
                  placeholder="/images/products/..."
                  className="w-full sm:flex-1 sm:min-w-[200px] rounded-xl border border-[#A8B49A]/40 bg-white px-3 py-2 text-xs"
                />
                <label className="inline-flex items-center gap-1 text-xs cursor-pointer bg-white px-3 py-2 rounded-xl border border-[#A8B49A]/40">
                  <Upload className="w-3.5 h-3.5" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0], idx)}
                  />
                </label>
                <label className="text-xs flex items-center gap-1">
                  <input
                    type="radio"
                    name="primaryImg"
                    checked={img.isPrimary}
                    onChange={() => setImages((prev) => prev.map((x, i) => ({ ...x, isPrimary: i === idx })))}
                  />
                  Primary
                </label>
                {images.length > 1 && (
                  <button type="button" onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))} className="text-[#79583D]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Variants & Packaging */}
          <div className="bg-white p-5 rounded-2xl border border-[#A8B49A]/25 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-[#344B35]">Packaging, Variants &amp; Pricing</h3>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: "",
                      packagingTypeId: packagingTypes[0]?.id || "",
                      variantName: "Pack of 2",
                      packSizeLabel: "2 Units",
                      weightOrVolume: "",
                      unitsPerPack: 2,
                      numberOfItems: 2,
                      price: "",
                      discountedPrice: "",
                      sku: "",
                      packagingImageUrl: "",
                      isDefault: false,
                      isActive: true,
                      stockQuantity: 0,
                      lowStockThreshold: 5,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#344B35] bg-[#F3EBDD] px-3 py-1.5 rounded-full"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variant
              </button>
            </div>

            {variants.map((v, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-[#F8F4E9] border border-[#A8B49A]/30 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">Variant / Pack Name *</label>
                    <input
                      required
                      value={v.variantName}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, variantName: e.target.value } : x)))}
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">Packaging Type *</label>
                    <select
                      value={v.packagingTypeId}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, packagingTypeId: e.target.value } : x)))}
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    >
                      {packagingTypes.map((pt) => (
                        <option key={pt.id} value={pt.id}>{pt.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">SKU</label>
                    <input
                      value={v.sku}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x)))}
                      placeholder="MAA-SKU-01"
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">Pack Size Label</label>
                    <input
                      value={v.packSizeLabel}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, packSizeLabel: e.target.value } : x)))}
                      placeholder="e.g. 3 Soap Bars"
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">Weight / Volume</label>
                    <input
                      value={v.weightOrVolume}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, weightOrVolume: e.target.value } : x)))}
                      placeholder="e.g. 100g / 250g / 500ml"
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">Items Included</label>
                    <input
                      type="number"
                      min={1}
                      value={v.numberOfItems}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, numberOfItems: Number(e.target.value), unitsPerPack: Number(e.target.value) } : x)))}
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={v.price}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, price: e.target.value } : x)))}
                      placeholder="Set Price"
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">Discounted Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={v.discountedPrice}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, discountedPrice: e.target.value } : x)))}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#66734B]">Stock Quantity</label>
                    <input
                      type="number"
                      min={0}
                      value={v.stockQuantity}
                      onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, stockQuantity: Number(e.target.value) } : x)))}
                      className="w-full rounded-lg border border-[#A8B49A]/40 bg-white px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="defaultVar"
                        checked={v.isDefault}
                        onChange={() => setVariants((prev) => prev.map((x, i) => ({ ...x, isDefault: i === idx })))}
                      />
                      Default Variant
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={v.isActive}
                        onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, isActive: e.target.checked } : x)))}
                      />
                      Active
                    </label>
                  </div>
                  {variants.length > 1 && (
                    <button type="button" onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))} className="text-[#79583D] hover:text-red-700 inline-flex items-center gap-1">
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="rounded-full border border-[#344B35]/30 px-6 py-2.5 text-sm font-semibold text-[#344B35]">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-full bg-[#344B35] hover:bg-[#66734B] text-white px-8 py-2.5 text-sm font-semibold disabled:opacity-60">
              {saving ? "Saving..." : "Save Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
