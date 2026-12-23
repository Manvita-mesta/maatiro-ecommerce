"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { PagedResult, Product } from "@/types";

export function SearchModal() {
  const { searchOpen, setSearchOpen } = useStore();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch<PagedResult<Product>>(
          `/api/catalog/products?search=${encodeURIComponent(trimmed)}&pageSize=6`
        );
        setResults(res.items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    router.push(`/shop${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ""}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#344B35]/50 backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-24 px-3 sm:px-4">
      <div className="bg-[#F8F4E9] w-full max-w-2xl rounded-2xl shadow-2xl border border-[#A8B49A]/40 overflow-hidden">
        <form onSubmit={handleSubmit} className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-5 py-3 sm:py-4 bg-white border-b border-[#A8B49A]/30">
          <Search className="w-5 h-5 text-[#66734B]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search herbal soaps, wild honey, gulkand, rose sharbat..."
            className="flex-1 bg-transparent outline-none text-[#344B35] placeholder:text-[#A8B49A] text-sm sm:text-base"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="p-1.5 rounded-full hover:bg-[#F3EBDD] text-[#66734B]"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="p-3 sm:p-4 max-h-[70vh] sm:max-h-96 overflow-y-auto">
          {loading && <p className="text-sm text-[#66734B] py-4 text-center">Searching MAATIRO collection...</p>}
          {!loading && query.trim() && results.length === 0 && (
            <p className="text-sm text-[#66734B] py-4 text-center">
              No products matched &ldquo;{query}&rdquo;. Try searching for Lemon, Charcoal, Honey, or Gulkand.
            </p>
          )}
          {!loading && results.length > 0 && (
            <div className="space-y-2">
              {results.map((p) => {
                const img = p.images.find((i) => i.isPrimary)?.imageUrl || p.images[0]?.imageUrl;
                const defVar = p.variants.find((v) => v.isDefault) || p.variants[0];
                const price = defVar?.discountedPrice ?? defVar?.price;
                return (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-4 p-2.5 rounded-xl bg-white hover:bg-[#F3EBDD] transition-colors border border-[#A8B49A]/20"
                  >
                    <img
                      src={resolveAssetUrl(img)}
                      alt={p.name}
                      className="w-14 h-14 object-cover rounded-lg"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-serif font-semibold text-[#344B35] truncate">{p.name}</p>
                      <p className="text-xs text-[#66734B]">
                        {p.categoryName} {defVar ? `· ${defVar.packagingTypeName}` : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {price && price > 0 ? (
                        <span className="text-sm font-semibold text-[#344B35]">₹{price.toFixed(2)}</span>
                      ) : (
                        <span className="text-xs text-[#79583D]">Enquire</span>
                      )}
                    </div>
                  </Link>
                );
              })}
              <button
                onClick={handleSubmit}
                className="w-full mt-2 py-2.5 text-sm font-medium text-[#344B35] hover:text-[#B28A42] inline-flex items-center justify-center gap-1.5"
              >
                View all search results <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
