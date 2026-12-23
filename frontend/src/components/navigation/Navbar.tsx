"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Heart,
  User,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  Home,
  Store,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { BrandLogo } from "@/components/common/BrandLogo";

export function Navbar() {
  const pathname = usePathname();
  const { user, cart, wishlist, storeSettings, setSearchOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [naturalOpen, setNaturalOpen] = useState(false);

  const isAdmin = user?.roles?.includes("Admin");

  const naturalLinks = [
    { label: "All Natural Products", href: "/shop" },
    { label: "Natural Honey", href: "/shop?category=natural-honey" },
    { label: "Traditional Products (Gulkand)", href: "/shop?category=traditional-natural-products" },
    { label: "Natural Beverages (Rose Sharbat)", href: "/shop?category=natural-beverages" },
    { label: "Herbal Extracts (Jamun Ark)", href: "/shop?category=herbal-extracts" },
  ];

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement Bar */}
      <div className="bg-[#344B35] text-[#F8F4E9] text-center py-2 px-3 sm:px-4 text-[10px] sm:text-xs tracking-[0.1em] sm:tracking-[0.14em] uppercase font-medium">
        {storeSettings.announcementText || "Rooted in Nature. Crafted with Care."}
      </div>

      {/* Main Sticky Navigation */}
      <nav className="bg-[#F8F4E9]/95 backdrop-blur-md border-b border-[#A8B49A]/30">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-1.5 sm:gap-4">
          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen((p) => !p)}
            className="lg:hidden p-1.5 sm:p-2 rounded-lg text-[#344B35] hover:bg-[#F3EBDD] shrink-0"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
          </button>

          {/* Brand Logo */}
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#344B35]">
            <Link
              href="/"
              className={`hover:text-[#B28A42] transition-colors ${pathname === "/" ? "text-[#B28A42]" : ""}`}
            >
              Home
            </Link>
            <Link
              href="/shop"
              className={`hover:text-[#B28A42] transition-colors ${pathname === "/shop" ? "text-[#B28A42]" : ""}`}
            >
              Shop
            </Link>
            <Link
              href="/shop?category=handmade-herbal-soaps"
              className="hover:text-[#B28A42] transition-colors"
            >
              Handmade Soaps
            </Link>

            {/* Dropdown: Natural Products */}
            <div
              className="relative"
              onMouseEnter={() => setNaturalOpen(true)}
              onMouseLeave={() => setNaturalOpen(false)}
            >
              <button
                type="button"
                onClick={() => setNaturalOpen((p) => !p)}
                className="inline-flex items-center gap-1 hover:text-[#B28A42] transition-colors py-2"
              >
                Natural Products
                <ChevronDown className="w-4 h-4" />
              </button>
              {naturalOpen && (
                <div className="absolute left-0 top-full w-64 rounded-2xl bg-white border border-[#A8B49A]/30 shadow-xl py-2 z-50">
                  {naturalLinks.map((item) => (
                    <Link
                      key={item.href + item.label}
                      href={item.href}
                      onClick={() => setNaturalOpen(false)}
                      className="block px-4 py-2.5 text-sm text-[#344B35] hover:bg-[#F8F4E9] hover:text-[#B28A42] transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/about"
              className={`hover:text-[#B28A42] transition-colors ${pathname === "/about" ? "text-[#B28A42]" : ""}`}
            >
              Our Story
            </Link>
            <Link
              href="/contact"
              className={`hover:text-[#B28A42] transition-colors ${pathname === "/contact" ? "text-[#B28A42]" : ""}`}
            >
              Contact Us
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-[#344B35] text-[#F8F4E9] hover:bg-[#66734B] transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#B28A42]" />
                Admin
              </Link>
            )}
          </div>

          {/* Right Icons */}
          <div className="flex items-center gap-0.5 sm:gap-2.5 text-[#344B35] shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="p-1.5 sm:p-2 rounded-full hover:bg-[#F3EBDD] transition-colors"
              aria-label="Search products"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              href="/wishlist"
              className="relative p-1.5 sm:p-2 rounded-full hover:bg-[#F3EBDD] transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B28A42] text-white text-[10px] font-semibold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href={user ? "/account" : "/login"}
              className="p-1.5 sm:p-2 rounded-full hover:bg-[#F3EBDD] transition-colors"
              aria-label={user ? "My Account" : "Sign In"}
              title={user ? user.fullName : "Sign In"}
            >
              <User className="w-5 h-5" />
            </Link>

            <Link
              href="/cart"
              className="relative p-1.5 sm:p-2 rounded-full hover:bg-[#F3EBDD] transition-colors"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-5 h-5" />
              {cart.totalItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#344B35] text-[#F8F4E9] text-[10px] font-semibold flex items-center justify-center">
                  {cart.totalItems}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#F8F4E9] border-t border-[#A8B49A]/30 px-4 py-4 space-y-2">
            <Link href="/" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-[#344B35]">
              Home
            </Link>
            <Link href="/shop" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-[#344B35]">
              Shop All
            </Link>
            <Link
              href="/shop?category=handmade-herbal-soaps"
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-[#344B35]"
            >
              Handmade Soaps
            </Link>
            <div className="pl-3 border-l-2 border-[#B28A42]/40 space-y-1.5 py-1">
              <p className="text-xs uppercase tracking-wider text-[#66734B] font-semibold">Natural Products</p>
              {naturalLinks.slice(1).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block py-1 text-sm text-[#344B35]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <Link href="/about" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-[#344B35]">
              Our Story
            </Link>
            <Link href="/contact" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-[#344B35]">
              Contact Us
            </Link>
            <Link href="/track-order" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-[#344B35]">
              Track Order
            </Link>
            {isAdmin && (
              <Link href="/admin" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-semibold text-[#B28A42]">
                Admin Dashboard
              </Link>
            )}
          </div>
        )}
      </nav>

      {/* Mobile Bottom Navigation Bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-[#F8F4E9]/95 backdrop-blur-md border-t border-[#A8B49A]/35 px-2 py-1.5 grid grid-cols-5 text-[10px] font-medium text-[#344B35]">
        <Link href="/" className={`flex flex-col items-center justify-center py-1 ${pathname === "/" ? "text-[#B28A42]" : ""}`}>
          <Home className="w-4 h-4 mb-0.5" />
          Home
        </Link>
        <Link href="/shop" className={`flex flex-col items-center justify-center py-1 ${pathname === "/shop" ? "text-[#B28A42]" : ""}`}>
          <Store className="w-4 h-4 mb-0.5" />
          Shop
        </Link>
        <Link href="/wishlist" className={`flex flex-col items-center justify-center py-1 ${pathname === "/wishlist" ? "text-[#B28A42]" : ""}`}>
          <span className="relative inline-flex">
            <Heart className="w-4 h-4 mb-0.5" />
            {wishlist.length > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-[#B28A42] text-white text-[9px] font-semibold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </span>
          Wishlist
        </Link>
        <Link href="/cart" className={`flex flex-col items-center justify-center py-1 ${pathname === "/cart" ? "text-[#B28A42]" : ""}`}>
          <span className="relative inline-flex">
            <ShoppingBag className="w-4 h-4 mb-0.5" />
            {cart.totalItems > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-[#344B35] text-[#F8F4E9] text-[9px] font-semibold flex items-center justify-center">
                {cart.totalItems}
              </span>
            )}
          </span>
          Cart
        </Link>
        <Link href={user ? "/account" : "/login"} className={`flex flex-col items-center justify-center py-1 ${pathname === "/account" || pathname === "/login" ? "text-[#B28A42]" : ""}`}>
          <User className="w-4 h-4 mb-0.5" />
          Account
        </Link>
      </div>
    </header>
  );
}
