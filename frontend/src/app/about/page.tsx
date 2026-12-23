"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Leaf, Sparkles, HeartHandshake } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function AboutPage() {
  const { storeSettings } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
      {/* Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-6 min-w-0 space-y-5">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">
            {storeSettings.brandName} · {storeSettings.tagline}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#344B35] leading-tight">
            {storeSettings.brandStoryHeading || "Rooted in Nature, Made with Care."}
          </h1>
          <p className="text-base text-[#66734B] leading-relaxed">
            {storeSettings.brandStoryContent ||
              "A celebration of simple ingredients, thoughtful craft and everyday rituals."}
          </p>
          <p className="text-sm text-[#79583D] leading-relaxed">
            MAATIRO brings together handmade herbal soaps, Wild Honey, traditional Chetri Rose Gulkand, Rose Sharbat, and Jamun Ark rooted in Kumbhalgarh and Kankroli, Rajsamand, Rajasthan.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white px-7 py-3.5 text-sm font-semibold transition-colors"
          >
            Explore the Collection <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="lg:col-span-6 min-w-0 grid grid-cols-2 gap-3 sm:gap-4">
          <img
            src="/images/brand/brand-book.jpg"
            alt="MAATIRO Brand Book — Rooted in Nature"
            className="rounded-2xl sm:rounded-3xl shadow-lg w-full h-52 sm:h-72 object-cover"
          />
          <img
            src="/images/brand/artisan-honey.jpg"
            alt="Traditional Wild Honey Harvest"
            className="rounded-2xl sm:rounded-3xl shadow-lg w-full h-52 sm:h-72 object-cover mt-4 sm:mt-6"
          />
        </div>
      </section>

      {/* Brand Values */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: Leaf,
            title: "Simple Natural Ingredients",
            desc: "Inspired by botanical staples including neem, tulsi, turmeric, saffron, sandalwood, walnut, charcoal, wild honey, Chetri rose, and jamun seeds.",
          },
          {
            icon: Sparkles,
            title: "Thoughtful Presentation",
            desc: "Each item is presented in packaging suited to its nature — individual soap packs and boxes, glass honey and gulkand jars, and sealed glass bottles.",
          },
          {
            icon: HeartHandshake,
            title: "Everyday Rituals",
            desc: "Designed to bring calm, honest natural care into daily skincare and wellness routines.",
          },
        ].map((v) => (
          <div key={v.title} className="bg-white rounded-2xl p-6 border border-[#A8B49A]/30 botanical-shadow space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#F3EBDD] flex items-center justify-center text-[#B28A42]">
              <v.icon className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#344B35]">{v.title}</h2>
            <p className="text-sm text-[#66734B] leading-relaxed">{v.desc}</p>
          </div>
        ))}
      </section>

      {/* Collection Lifestyle Gallery */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">Crafted Collection</p>
          <h2 className="font-serif text-3xl font-semibold text-[#344B35] mt-1">From Our Table to Yours</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <img src="/images/products/rose-sharbat-sunset.jpg" alt="MAATIRO Rose Sharbat" className="rounded-2xl w-full h-64 object-cover shadow-md" />
          <img src="/images/products/gulkand-chetri-rose.jpg" alt="MAATIRO Gulkand" className="rounded-2xl w-full h-64 object-cover shadow-md" />
          <img src="/images/brand/soap-polaroid-collage.jpg" alt="MAATIRO Soap Collection" className="rounded-2xl w-full h-64 object-cover shadow-md" />
        </div>
      </section>
    </div>
  );
}
