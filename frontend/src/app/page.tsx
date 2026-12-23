"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Leaf,
  PackageCheck,
  Sparkles,
  ShoppingBag,
  Instagram,
  Send,
  AlertTriangle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { PagedResult, Product } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";

const INSTAGRAM_GALLERY = [
  { src: "/images/products/lemon-soap.jpg", alt: "MAATIRO Lemon Handmade Soap" },
  { src: "/images/products/detox-charcoal-soap.jpg", alt: "MAATIRO Detox Charcoal Herbal Soap" },
  { src: "/images/products/gulkand-chetri-rose.jpg", alt: "MAATIRO Gulkand Chetri Rose" },
  { src: "/images/products/wild-honey-jar.jpg", alt: "MAATIRO Wild Honey Jar" },
  { src: "/images/products/rose-sharbat-sunset.jpg", alt: "MAATIRO Rose Sharbat" },
  { src: "/images/products/jamun-ark.jpg", alt: "MAATIRO Jamun Ark" },
];

export default function HomePage() {
  const { categories, storeSettings, backendReachable, showToast } = useStore();
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadFeatured() {
      try {
        const res = await apiFetch<PagedResult<Product>>("/api/catalog/products?featured=true&pageSize=8");
        if (active) setFeaturedProducts(res.items);
      } catch {
        if (active) setFeaturedProducts([]);
      } finally {
        if (active) setLoadingFeatured(false);
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await apiFetch<{ message: string }>("/api/store/newsletter", {
        method: "POST",
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      showToast(res.message, "success");
      setNewsletterEmail("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Subscription failed.", "error");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div>
      {!backendReachable && (
        <div className="bg-[#79583D] text-white text-xs py-2.5 px-4 text-center flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-200 shrink-0" />
          <span>
            ASP.NET Core backend API is currently unreachable at{" "}
            <code className="underline">{process.env.NEXT_PUBLIC_API_URL || "http://localhost:5080"}</code>. Start the C# backend to load live catalog, cart, and order data.
          </span>
        </div>
      )}

      {/* B. Hero Section */}
      <section className="relative bg-[#F3EBDD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-22 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 min-w-0 space-y-5 sm:space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 border border-[#A8B49A]/40 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#66734B] font-semibold">
              <Leaf className="w-3.5 h-3.5 text-[#B28A42] shrink-0" />
              {storeSettings.tagline || "PURE BY NATURE"}
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-semibold text-[#344B35] leading-[1.08]">
              {storeSettings.heroHeading || "Nature's Goodness, Crafted for You."}
            </h1>
            <p className="text-base sm:text-lg text-[#66734B] leading-relaxed max-w-xl">
              {storeSettings.heroSubheading ||
                "Discover the beauty of nature through thoughtfully crafted herbal soaps and natural products."}
            </p>
            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-[#F8F4E9] px-7 py-3.5 text-sm font-semibold transition-colors shadow-md"
              >
                Explore Our Collection
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full border border-[#344B35]/35 bg-white/70 hover:bg-white text-[#344B35] px-7 py-3.5 text-sm font-semibold transition-colors"
              >
                Discover Our Story
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-w-0 grid grid-cols-12 gap-2.5 sm:gap-4 items-center">
            <div className="col-span-7 rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-white/60 aspect-[4/4.3]">
              <img
                src={resolveAssetUrl(storeSettings.heroImageUrl || "/images/brand/brand-book.jpg")}
                alt="MAATIRO – The Brand Book, Rooted in Nature"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-5 space-y-2.5 sm:space-y-4">
              <div className="rounded-2xl overflow-hidden shadow-lg border border-white/60 aspect-square">
                <img
                  src="/images/products/neem-aloe-vera-soap.jpg"
                  alt="MAATIRO Neem and Aloe Vera Herbal Soap"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-2xl overflow-hidden shadow-lg border border-white/60 aspect-[4/3]">
                <img
                  src="/images/products/wild-honey-jar.jpg"
                  alt="MAATIRO Wild Honey Jar"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. Shop by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">
              Curated Collections
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35] mt-1">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#344B35] hover:text-[#B28A42]"
          >
            View All Products <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group bg-white rounded-2xl border border-[#A8B49A]/25 overflow-hidden botanical-shadow botanical-card-hover flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#F3EBDD] overflow-hidden">
                <img
                  src={resolveAssetUrl(cat.imageUrl)}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3 min-w-0">
                <div className="min-w-0">
                  <h3 className="font-serif text-sm sm:text-lg font-semibold text-[#344B35] group-hover:text-[#B28A42] transition-colors leading-snug">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#66734B] mt-1 sm:mt-1.5 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#344B35] group-hover:text-[#B28A42]">
                  Explore <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* D. Featured Products */}
      <section className="bg-[#F3EBDD]/65 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">
                Botanical Favourites
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35] mt-1">
                Featured Products
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#344B35] hover:text-[#B28A42]"
            >
              Browse Full Catalogue <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingFeatured ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-72 sm:h-88 rounded-2xl bg-white/70 animate-pulse border border-[#A8B49A]/20" />
              ))}
            </div>
          ) : featuredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-white p-8 text-center border border-[#A8B49A]/30">
              <p className="text-sm text-[#66734B]">
                Connect the ASP.NET Core backend API to display featured products from PostgreSQL.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* E. Brand Story Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 min-w-0 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-3xl overflow-hidden shadow-lg aspect-[3/4]">
              <img
                src="/images/brand/artisan-honey.jpg"
                alt="Traditional natural harvest with MAATIRO Wild Honey"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-3xl overflow-hidden shadow-lg aspect-[3/4] mt-6">
              <img
                src="/images/products/gulkand-chetri-rose.jpg"
                alt="MAATIRO Gulkand made from Chetri Rose"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">
              Our Philosophy
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35]">
              {storeSettings.brandStoryHeading || "Rooted in Nature, Made with Care."}
            </h2>
            <p className="text-base text-[#66734B] leading-relaxed">
              {storeSettings.brandStoryContent ||
                "A celebration of simple ingredients, thoughtful craft and everyday rituals."}
            </p>
            <p className="text-sm text-[#79583D] leading-relaxed">
              From handmade herbal soaps and wild honey to traditional Chetri Rose preparations from Kumbhalgarh, Rajasthan, every MAATIRO offering honours purity, simplicity, and mindful presentation.
            </p>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-[#F8F4E9] px-6 py-3 text-sm font-semibold transition-colors"
            >
              Read Our Brand Story <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* F. Why Choose MAATIRO? */}
      <section className="bg-[#344B35] text-[#F8F4E9] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">
              The MAATIRO Promise
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
              Why Choose MAATIRO?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Leaf,
                title: "Nature-Inspired Products",
                desc: "Crafted around botanical soaps, wild honey, rose preparations, and herbal extracts.",
              },
              {
                icon: PackageCheck,
                title: "Thoughtfully Presented Collections",
                desc: "Individual soap packs, boxes, glass jars, and bottles tailored to each product.",
              },
              {
                icon: Sparkles,
                title: "Traditional Product Inspiration",
                desc: "Celebrating time-honoured regional creations like Chetri Rose Gulkand and Jamun Ark.",
              },
              {
                icon: ShoppingBag,
                title: "Convenient Online Shopping",
                desc: "Clear packaging options, secure Razorpay checkout, and direct WhatsApp assistance.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-white/5 border border-white/10 p-6 space-y-3 hover:bg-white/10 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-[#B28A42]/20 flex items-center justify-center text-[#B28A42]">
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-[#F3EBDD]/80 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* G. Promotional Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="rounded-3xl bg-[#F3EBDD] border border-[#A8B49A]/35 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center botanical-shadow">
          <div className="lg:col-span-6 min-w-0 p-5 sm:p-12 space-y-4 sm:space-y-5">
            <span className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">
              Herbal Soap Collection
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#344B35]">
              {storeSettings.promotionalBannerTitle || "Handmade Herbal Soap Collection"}
            </h2>
            <p className="text-sm sm:text-base text-[#66734B] leading-relaxed">
              {storeSettings.promotionalBannerSubtitle ||
                "Explore Lemon, Orange, Honey Almond, Neem Tulsi, Walnut Scrub, Detox Charcoal, D-Tan, Ubtan, Red Wine, and Neem & Aloe Vera soaps."}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/shop?category=handmade-herbal-soaps"
                className="inline-flex items-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-[#F8F4E9] px-6 py-3 text-sm font-semibold transition-colors"
              >
                Shop Herbal Soaps <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 min-w-0 grid grid-cols-2 gap-2.5 sm:gap-3 p-4 sm:p-6">
            <img
              src="/images/products/dtan-herbal-soap.jpg"
              alt="MAATIRO D-Tan Herbal Soap Box"
              className="rounded-2xl w-full h-36 sm:h-56 object-cover shadow-md"
            />
            <img
              src="/images/products/detox-charcoal-soap.jpg"
              alt="MAATIRO Detox Charcoal Herbal Soap Box"
              className="rounded-2xl w-full h-36 sm:h-56 object-cover shadow-md"
            />
          </div>
        </div>
      </section>

      {/* H. Instagram Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">
              Connect With Us
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#344B35] mt-1">
              Follow {storeSettings.instagramHandle || "@maatiro.official"}
            </h2>
          </div>
          <a
            href={storeSettings.instagramUrl || "https://www.instagram.com/maatiro.official/"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[#344B35]/30 px-5 py-2.5 text-xs font-semibold text-[#344B35] hover:bg-[#344B35] hover:text-white transition-colors"
          >
            <Instagram className="w-4 h-4" />
            Visit Instagram
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {INSTAGRAM_GALLERY.map((item, idx) => (
            <a
              key={idx}
              href={storeSettings.instagramUrl || "https://www.instagram.com/maatiro.official/"}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square rounded-2xl overflow-hidden bg-[#F3EBDD] border border-[#A8B49A]/25"
            >
              <img
                src={item.src}
                alt={item.alt}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-[#344B35]/0 group-hover:bg-[#344B35]/30 transition-colors flex items-center justify-center">
                <Instagram className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* I. Newsletter Subscription */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="rounded-3xl bg-white border border-[#A8B49A]/35 p-5 sm:p-12 text-center botanical-shadow space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">
            Stay Connected
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#344B35]">
            Join the MAATIRO Journal
          </h2>
          <p className="text-sm text-[#66734B] max-w-lg mx-auto">
            Receive updates on new botanical additions, seasonal releases, and thoughtful nature rituals.
          </p>
          <form onSubmit={handleSubscribe} className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5 pt-2">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 rounded-full border border-[#A8B49A]/50 bg-[#F8F4E9] px-5 py-3 text-sm text-[#344B35] outline-none focus:border-[#344B35]"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-[#F8F4E9] px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {subscribing ? "Saving..." : "Subscribe"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
