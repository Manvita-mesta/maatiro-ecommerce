"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredToken } from "@/lib/api";
import { Cart, Category, CheckoutPreview, ShippingSettings, StoreSettings, UserProfile, WishlistItem } from "@/types";

export interface Toast {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

interface StoreContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  cart: Cart;
  wishlist: WishlistItem[];
  categories: Category[];
  storeSettings: StoreSettings;
  shippingSettings: ShippingSettings;
  backendReachable: boolean;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toasts: Toast[];
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  dismissToast: (id: string) => void;
  setAuthSession: (token: string, user: UserProfile) => Promise<void>;
  logout: () => void;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  refreshStoreData: () => Promise<void>;
  addToCart: (variantId: string, quantity?: number) => Promise<boolean>;
  buyNow: (variantId: string, quantity?: number) => Promise<boolean>;
  updateCartItem: (itemId: string, quantity: number, newVariantId?: string) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  toggleWishlist: (productId: string, variantId?: string) => Promise<void>;
  removeWishlistItem: (wishlistItemId: string) => Promise<void>;
  moveWishlistToCart: (wishlistItemId: string) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
}

const DEFAULT_SETTINGS: StoreSettings = {
  brandName: "MAATIRO",
  tagline: "PURE BY NATURE",
  announcementText: "Rooted in Nature. Crafted with Care.",
  heroHeading: "Nature's Goodness, Crafted for You.",
  heroSubheading: "Discover the beauty of nature through thoughtfully crafted herbal soaps and natural products.",
  heroImageUrl: "/images/brand/brand-book.jpg",
  promotionalBannerTitle: "Handmade Herbal Soap Collection",
  promotionalBannerSubtitle: "Thoughtfully crafted botanical soaps inspired by time-honoured natural ingredients.",
  promotionalBannerImageUrl: "/images/banners/ubtan-promo.jpg",
  brandStoryHeading: "Rooted in Nature, Made with Care.",
  brandStoryContent: "A celebration of simple ingredients, thoughtful craft and everyday rituals.",
  businessAddress: "Nai Abadi, Rakesh Jain Colony, Kankroli, Rajsamand, Rajasthan 313324, India",
  businessHours: "Open 24 hours",
  instagramHandle: "@maatiro.official",
  instagramUrl: "https://www.instagram.com/maatiro.official/",
  isWhatsAppCloudEnabled: false,
};

const EMPTY_CART: Cart = {
  id: "",
  items: [],
  totalItems: 0,
  subtotal: 0,
  shippingCharge: 0,
  estimatedTotal: 0,
  hasUnpricedItems: false,
  hasStockIssues: false,
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [shippingSettings, setShippingSettings] = useState<ShippingSettings>({
    flatRate: 0,
    freeShippingThreshold: 0,
    isFreeShippingEnabled: false,
    estimatedDeliveryDays: "",
  });
  const [backendReachable, setBackendReachable] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "info") => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiFetch<Cart>("/api/cart");
      setCart(data);
    } catch {
      // Backend offline handled cleanly
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const data = await apiFetch<WishlistItem[]>("/api/wishlist");
      setWishlist(data);
    } catch {
      // Ignore if backend offline
    }
  }, []);

  const refreshStoreData = useCallback(async () => {
    try {
      const [settings, cats, shipping] = await Promise.all([
        apiFetch<StoreSettings>("/api/store/settings"),
        apiFetch<Category[]>("/api/catalog/categories"),
        apiFetch<ShippingSettings>("/api/store/shipping").catch(() => null),
      ]);
      setStoreSettings(settings);
      setCategories(cats);
      if (shipping) setShippingSettings(shipping);
      setBackendReachable(true);
    } catch {
      setBackendReachable(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      await refreshStoreData();
      const token = getStoredToken();
      if (token) {
        try {
          const me = await apiFetch<UserProfile>("/api/auth/me");
          if (mounted) setUser(me);
        } catch {
          localStorage.removeItem("maatiro_jwt");
        }
      }
      if (mounted) setAuthLoading(false);
      await Promise.all([refreshCart(), refreshWishlist()]);
    }
    init();
    return () => {
      mounted = false;
    };
  }, [refreshStoreData, refreshCart, refreshWishlist]);

  const setAuthSession = useCallback(
    async (token: string, profile: UserProfile) => {
      localStorage.setItem("maatiro_jwt", token);
      setUser(profile);
      await Promise.all([refreshCart(), refreshWishlist()]);
    },
    [refreshCart, refreshWishlist]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("maatiro_jwt");
    setUser(null);
    refreshCart();
    refreshWishlist();
    showToast("You have been signed out.", "info");
  }, [refreshCart, refreshWishlist, showToast]);

  const addToCart = useCallback(
    async (variantId: string, quantity = 1): Promise<boolean> => {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        showToast("Please select a valid quantity (1–99).", "error");
        return false;
      }
      try {
        const updated = await apiFetch<Cart>("/api/cart/items", {
          method: "POST",
          body: JSON.stringify({ productVariantId: variantId, quantity }),
        });
        setCart(updated);
        showToast("Added to your shopping bag.", "success");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not add item to cart.", "error");
        return false;
      }
    },
    [showToast]
  );

  const buyNow = useCallback(
    async (variantId: string, quantity = 1): Promise<boolean> => {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        showToast("Please select a valid quantity (1–99).", "error");
        return false;
      }
      try {
        const preview = await apiFetch<CheckoutPreview>("/api/orders/buy-now-preview", {
          method: "POST",
          body: JSON.stringify({ productVariantId: variantId, quantity }),
        });
        if (preview.hasUnpricedItems) {
          showToast("Price is not configured yet for this product.", "error");
          return false;
        }
        if (preview.hasStockIssues) {
          const avail = preview.items[0]?.availableStock ?? 0;
          showToast(avail > 0 ? `Only ${avail} units available in stock.` : "This product is currently out of stock.", "error");
          return false;
        }
        if (typeof window !== "undefined") {
          sessionStorage.setItem("maatiro_buy_now", JSON.stringify({ variantId, quantity }));
        }
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Unable to prepare Buy Now checkout.", "error");
        return false;
      }
    },
    [showToast]
  );

  const updateCartItem = useCallback(
    async (itemId: string, quantity: number, newVariantId?: string) => {
      try {
        const updated = await apiFetch<Cart>(`/api/cart/items/${itemId}`, {
          method: "PUT",
          body: JSON.stringify({ quantity, newProductVariantId: newVariantId ?? null }),
        });
        setCart(updated);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Unable to update cart item.", "error");
      }
    },
    [showToast]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      try {
        const updated = await apiFetch<Cart>(`/api/cart/items/${itemId}`, { method: "DELETE" });
        setCart(updated);
        showToast("Removed from cart.", "info");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Unable to remove cart item.", "error");
      }
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    async (productId: string, variantId?: string) => {
      try {
        const existing = wishlist.find((w) => w.productId === productId);
        if (existing) {
          const updated = await apiFetch<WishlistItem[]>(`/api/wishlist/items/${existing.id}`, { method: "DELETE" });
          setWishlist(updated);
          showToast("Removed from wishlist.", "info");
        } else {
          const updated = await apiFetch<WishlistItem[]>("/api/wishlist/items", {
            method: "POST",
            body: JSON.stringify({ productId, productVariantId: variantId ?? null }),
          });
          setWishlist(updated);
          showToast("Saved to your wishlist.", "success");
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not update wishlist.", "error");
      }
    },
    [wishlist, showToast]
  );

  const removeWishlistItem = useCallback(
    async (wishlistItemId: string) => {
      try {
        const updated = await apiFetch<WishlistItem[]>(`/api/wishlist/items/${wishlistItemId}`, {
          method: "DELETE",
        });
        setWishlist(updated);
        showToast("Removed from wishlist.", "info");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not remove item.", "error");
      }
    },
    [showToast]
  );

  const moveWishlistToCart = useCallback(
    async (wishlistItemId: string) => {
      try {
        const updatedCart = await apiFetch<Cart>(`/api/wishlist/items/${wishlistItemId}/move-to-cart`, {
          method: "POST",
        });
        setCart(updatedCart);
        await refreshWishlist();
        showToast("Moved to shopping bag.", "success");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not move item to cart.", "error");
      }
    },
    [refreshWishlist, showToast]
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlist.some((w) => w.productId === productId),
    [wishlist]
  );

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        cart,
        wishlist,
        categories,
        storeSettings,
        shippingSettings,
        backendReachable,
        searchOpen,
        setSearchOpen,
        toasts,
        showToast,
        dismissToast,
        setAuthSession,
        logout,
        refreshCart,
        refreshWishlist,
        refreshStoreData,
        addToCart,
        buyNow,
        updateCartItem,
        removeCartItem,
        toggleWishlist,
        removeWishlistItem,
        moveWishlistToCart,
        isInWishlist,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
