"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { PackagingType, PagedResult, Product } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { categories } = useStore();

  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [packaging, setPackaging] = useState(searchParams.get("packaging") || "");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStock, setInStock] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [packagingTypes, setPackagingTypes] = useState<PackagingType[]>([]);
  const [result, setResult] = useState<PagedResult<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);

  useEffect(() => {
    setCategory(searchParams.get("category") || "");
    setSearch(searchParams.get("search") || "");
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    apiFetch<PackagingType[]>("/api/catalog/packaging-types")
      .then(setPackagingTypes)
      .catch(() => setPackagingTypes([]));

    try {
      const raw = localStorage.getItem("maatiro_recently_viewed");
      if (raw) setRecentlyViewed(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const params = new URLSearchParams();
      if (category) params.set("category", category);
      if (packaging) params.set("packaging", packaging);
      if (search.trim()) params.set("search", search.trim());
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (inStock) params.set("inStock", "true");
      if (featuredOnly) params.set("featured", "true");
      params.set("sort", sort);
      params.set("page", String(page));
      params.set("pageSize", "12");

      try {
        const data = await apiFetch<PagedResult<Product>>(`/api/catalog/products?${params.toString()}`);
        if (active) setResult(data);
      } catch {
        if (active) setResult({ items: [], totalCount: 0, page: 1, pageSize: 12, totalPages: 0 });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [category, packaging, search, minPrice, maxPrice, inStock, featuredOnly, sort, page]);

  const clearFilters = () => {
    setCategory("");
    setPackaging("");
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setFeaturedOnly(false);
    setSort("newest");
    setPage(1);
    router.replace("/shop");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#A8B49A]/30">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">
            MAATIRO Collection
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35] mt-1">
            Shop Natural & Herbal Products
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#66734B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search products..."
              className="pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#A8B49A]/40 text-sm outline-none focus:border-[#344B35] w-56"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-full bg-white border border-[#A8B49A]/40 px-4 py-2.5 text-sm text-[#344B35] outline-none focus:border-[#344B35]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            onClick={() => setFiltersOpen((p) => !p)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-full bg-white border border-[#A8B49A]/40 px-4 py-2.5 text-sm font-medium text-[#344B35]"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside className={`lg:col-span-3 space-y-6 ${filtersOpen ? "block" : "hidden lg:block"}`}>
          <div className="bg-white rounded-2xl p-5 border border-[#A8B49A]/25 space-y-6 botanical-shadow">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#344B35]">Refine Collection</h2>
              <button onClick={clearFilters} className="text-xs text-[#79583D] hover:underline inline-flex items-center gap-1">
                <X className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            {/* Category Filter */}
            <div>
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#66734B] mb-2.5">Category</h3>
              <div className="space-y-1.5">
                <button
                  onClick={() => { setCategory(""); setPage(1); }}
                  className={`w-full text-left text-sm px-3 py-2 rounded-xl transition-colors ${
                    category === "" ? "bg-[#344B35] text-white" : "hover:bg-[#F8F4E9] text-[#344B35]"
                  }`}
                >
                  All Products
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => { setCategory(c.slug); setPage(1); }}
                    className={`w-full text-left text-sm px-3 py-2 rounded-xl transition-colors flex items-center justify-between ${
                      category === c.slug ? "bg-[#344B35] text-white" : "hover:bg-[#F8F4E9] text-[#344B35]"
                    }`}
                  >
                    <span>{c.name}</span>
                    <span className="text-xs opacity-75">{c.productCount}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Packaging Type Filter */}
            <div>
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#66734B] mb-2.5">Packaging</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => { setPackaging(""); setPage(1); }}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    packaging === "" ? "bg-[#344B35] text-white border-[#344B35]" : "border-[#A8B49A]/50 text-[#344B35]"
                  }`}
                >
                  All
                </button>
                {packagingTypes.map((pt) => (
                  <button
                    key={pt.id}
                    onClick={() => { setPackaging(pt.name); setPage(1); }}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                      packaging === pt.name ? "bg-[#344B35] text-white border-[#344B35]" : "border-[#A8B49A]/50 text-[#344B35]"
                    }`}
                  >
                    {pt.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Filter */}
            <div>
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#66734B] mb-2.5">Price Range (₹)</h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                  className="rounded-xl border border-[#A8B49A]/40 bg-[#F8F4E9] px-3 py-2 text-xs outline-none"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                  className="rounded-xl border border-[#A8B49A]/40 bg-[#F8F4E9] px-3 py-2 text-xs outline-none"
                />
              </div>
            </div>

            {/* Availability & Featured */}
            <div className="space-y-2.5 pt-2 border-t border-[#A8B49A]/25">
              <label className="flex items-center gap-2.5 text-sm text-[#344B35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => { setInStock(e.target.checked); setPage(1); }}
                  className="accent-[#344B35] rounded"
                />
                In Stock Only
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#344B35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={featuredOnly}
                  onChange={(e) => { setFeaturedOnly(e.target.checked); setPage(1); }}
                  className="accent-[#344B35] rounded"
                />
                Featured Products
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-88 rounded-2xl bg-white/70 animate-pulse border border-[#A8B49A]/20" />
              ))}
            </div>
          ) : result && result.items.length > 0 ? (
            <>
              <p className="text-xs text-[#66734B] mb-4">
                Showing {result.items.length} of {result.totalCount} products
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {result.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: result.totalPages }).map((_, idx) => {
                    const p = idx + 1;
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-10 h-10 rounded-full text-sm font-semibold transition-colors ${
                          p === result.page
                            ? "bg-[#344B35] text-white"
                            : "bg-white text-[#344B35] border border-[#A8B49A]/40 hover:bg-[#F3EBDD]"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-2xl p-12 text-center border border-[#A8B49A]/30">
              <p className="font-serif text-2xl text-[#344B35]">No matching products found</p>
              <p className="text-sm text-[#66734B] mt-2">
                Try adjusting your filters or ensure the ASP.NET Core backend is running.
              </p>
              <button
                onClick={clearFilters}
                className="mt-5 rounded-full bg-[#344B35] text-white px-6 py-2.5 text-sm font-semibold"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#A8B49A]/30">
          <h2 className="font-serif text-2xl font-semibold text-[#344B35] mb-6">Recently Viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentlyViewed.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-10 text-sm text-[#66734B]">Loading collection...</div>}>
      <ShopContent />
    </Suspense>
  );
}
