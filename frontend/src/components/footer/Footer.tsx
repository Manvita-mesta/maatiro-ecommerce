"use client";

import React from "react";
import Link from "next/link";
import { Instagram, MapPin, Phone, Mail, MessageCircle } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export function Footer() {
  const { storeSettings } = useStore();
  const waUrl = buildWhatsAppUrl(
    storeSettings.whatsAppNumber,
    "Namaste MAATIRO team, I would like to know more about your natural products."
  );

  return (
    <footer className="bg-[#344B35] text-[#F8F4E9] mt-14 sm:mt-20 pb-16 sm:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
        {/* Brand Column */}
        <div className="space-y-4">
          <div>
            <p className="font-serif text-2xl tracking-[0.2em] font-semibold text-white">
              {storeSettings.brandName || "MAATIRO"}
            </p>
            <p className="text-[11px] tracking-[0.28em] text-[#B28A42] mt-1">
              {storeSettings.tagline || "PURE BY NATURE"}
            </p>
          </div>
          <p className="text-sm text-[#F3EBDD]/85 leading-relaxed">
            {storeSettings.brandStoryContent || "A celebration of simple ingredients, thoughtful craft and everyday rituals."}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
            <a
              href={storeSettings.instagramUrl || "https://www.instagram.com/maatiro.official/"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs px-3 py-2 rounded-full bg-white/10 hover:bg-[#B28A42] text-white transition-colors"
            >
              <Instagram className="w-4 h-4" />
              {storeSettings.instagramHandle || "@maatiro.official"}
            </a>
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-full bg-white/10 hover:bg-[#B28A42] text-white transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            ) : (
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-full bg-white/10 hover:bg-[#B28A42] text-white transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Enquire
              </Link>
            )}
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#B28A42] mb-4">Quick Links</h3>
          <ul className="space-y-2.5 text-sm text-[#F3EBDD]/85">
            <li><Link href="/" className="hover:text-[#B28A42] transition-colors">Home</Link></li>
            <li><Link href="/shop" className="hover:text-[#B28A42] transition-colors">Shop Collection</Link></li>
            <li><Link href="/about" className="hover:text-[#B28A42] transition-colors">Our Story</Link></li>
            <li><Link href="/track-order" className="hover:text-[#B28A42] transition-colors">Track Order</Link></li>
            <li><Link href="/contact" className="hover:text-[#B28A42] transition-colors">Contact Us</Link></li>
          </ul>
        </div>

        {/* Shop Categories */}
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#B28A42] mb-4">Shop Categories</h3>
          <ul className="space-y-2.5 text-sm text-[#F3EBDD]/85">
            <li>
              <Link href="/shop?category=handmade-herbal-soaps" className="hover:text-[#B28A42] transition-colors">
                Handmade Herbal Soaps
              </Link>
            </li>
            <li>
              <Link href="/shop?category=natural-honey" className="hover:text-[#B28A42] transition-colors">
                Natural Honey
              </Link>
            </li>
            <li>
              <Link href="/shop?category=traditional-natural-products" className="hover:text-[#B28A42] transition-colors">
                Traditional Natural Products
              </Link>
            </li>
            <li>
              <Link href="/shop?category=natural-beverages" className="hover:text-[#B28A42] transition-colors">
                Natural Beverages
              </Link>
            </li>
            <li>
              <Link href="/shop?category=herbal-extracts" className="hover:text-[#B28A42] transition-colors">
                Herbal Extracts
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Info & Policies */}
        <div className="space-y-3 text-sm text-[#F3EBDD]/85 min-w-0">
          <h3 className="font-serif text-lg font-semibold text-[#B28A42] mb-4">Visit & Contact</h3>
          <p className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 shrink-0 text-[#B28A42] mt-1" />
            <span className="break-words min-w-0">{storeSettings.businessAddress}</span>
          </p>
          {storeSettings.contactPhone && (
            <p className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 shrink-0 text-[#B28A42]" />
              <span className="break-words min-w-0">{storeSettings.contactPhone}</span>
            </p>
          )}
          {storeSettings.contactEmail && (
            <p className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 shrink-0 text-[#B28A42]" />
              <span className="break-all min-w-0">{storeSettings.contactEmail}</span>
            </p>
          )}
          <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
            <Link href="/policies/privacy-policy" className="hover:text-[#B28A42]">Privacy Policy</Link>
            <Link href="/policies/terms-and-conditions" className="hover:text-[#B28A42]">Terms & Conditions</Link>
            <Link href="/policies/shipping-policy" className="hover:text-[#B28A42]">Shipping Policy</Link>
            <Link href="/policies/return-refund-policy" className="hover:text-[#B28A42]">Return & Refund</Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 text-center text-xs text-[#A8B49A]">
        © {new Date().getFullYear()} MAATIRO – Pure by Nature. All rights reserved.
      </div>
    </footer>
  );
}
