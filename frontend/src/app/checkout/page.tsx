"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Tag,
  MapPin,
  CreditCard,
  AlertCircle,
  Minus,
  Plus,
  Zap,
  ArrowRight,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { Address, CheckoutPreview, CreateRazorpayOrderResponse, Order } from "@/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isBuyNowMode = searchParams.get("mode") === "buy-now";

  const { user, cart, refreshCart, showToast } = useStore();

  const [buyNowData, setBuyNowData] = useState<{ variantId: string; quantity: number } | null>(null);
  const [buyNowPreview, setBuyNowPreview] = useState<CheckoutPreview | null>(null);
  const [buyNowLoading, setBuyNowLoading] = useState(isBuyNowMode);

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [saveAddress, setSaveAddress] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [houseFlatNumber, setHouseFlatNumber] = useState("");
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [landmark, setLandmark] = useState("");
  const [notes, setNotes] = useState("");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [gatewayMessage, setGatewayMessage] = useState<string | null>(null);
  const [pendingOrderLink, setPendingOrderLink] = useState<string | null>(null);

  const loadBuyNowPreview = useCallback(
    async (variantId: string, quantity: number, coupon?: string) => {
      setBuyNowLoading(true);
      try {
        const preview = await apiFetch<CheckoutPreview>("/api/orders/buy-now-preview", {
          method: "POST",
          body: JSON.stringify({
            productVariantId: variantId,
            quantity,
            couponCode: coupon || null,
          }),
        });
        setBuyNowPreview(preview);
        if (preview.couponCode) {
          setAppliedCoupon(preview.couponCode);
          setDiscountAmount(preview.discountAmount);
        } else if (!coupon) {
          setAppliedCoupon("");
          setDiscountAmount(0);
        }
      } catch (err) {
        setBuyNowPreview(null);
        showToast(err instanceof Error ? err.message : "Could not load Buy Now item.", "error");
      } finally {
        setBuyNowLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!isBuyNowMode) {
      setBuyNowLoading(false);
      return;
    }
    try {
      const raw = sessionStorage.getItem("maatiro_buy_now");
      if (!raw) {
        setBuyNowLoading(false);
        return;
      }
      const parsed = JSON.parse(raw) as { variantId: string; quantity: number };
      if (parsed?.variantId) {
        const qty = Math.min(Math.max(1, Number(parsed.quantity) || 1), 99);
        setBuyNowData({ variantId: parsed.variantId, quantity: qty });
        loadBuyNowPreview(parsed.variantId, qty);
      } else {
        setBuyNowLoading(false);
      }
    } catch {
      setBuyNowLoading(false);
    }
  }, [isBuyNowMode, loadBuyNowPreview]);

  const fillAddress = (a: Address) => {
    setCustomerName(a.fullName);
    setCustomerPhone(a.phone);
    setHouseFlatNumber(a.houseFlatNumber);
    setStreet(a.street);
    setArea(a.area);
    setCity(a.city);
    setState(a.state);
    setPinCode(a.pinCode);
    setLandmark(a.landmark || "");
  };

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => prev || user.phoneNumber || "");
      apiFetch<Address[]>("/api/auth/addresses")
        .then((list) => {
          setSavedAddresses(list);
          const def = list.find((a) => a.isDefault) || list[0];
          if (def) {
            setSelectedAddressId(def.id);
            fillAddress(def);
          }
        })
        .catch(() => setSavedAddresses([]));
    }
  }, [user]);

  const activeItems = isBuyNowMode ? buyNowPreview?.items ?? [] : cart.items;
  const activeSubtotal = isBuyNowMode ? buyNowPreview?.subtotal ?? 0 : cart.subtotal;
  const activeShipping = isBuyNowMode ? buyNowPreview?.shippingCharge ?? 0 : cart.shippingCharge;
  const activeHasStockIssues = isBuyNowMode ? Boolean(buyNowPreview?.hasStockIssues) : cart.hasStockIssues;
  const activeHasUnpriced = isBuyNowMode ? Boolean(buyNowPreview?.hasUnpricedItems) : cart.hasUnpricedItems;

  const handleBuyNowQty = async (nextQty: number) => {
    if (!buyNowData) return;
    const item = buyNowPreview?.items[0];
    const maxStock = Math.max(1, item?.availableStock ?? 99);
    const clamped = Math.min(Math.max(1, nextQty), maxStock);
    const nextData = { ...buyNowData, quantity: clamped };
    setBuyNowData(nextData);
    sessionStorage.setItem("maatiro_buy_now", JSON.stringify(nextData));
    await loadBuyNowPreview(buyNowData.variantId, clamped, appliedCoupon || undefined);
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await apiFetch<{ isValid: boolean; code: string; discountAmount: number; message: string }>(
        "/api/orders/validate-coupon",
        {
          method: "POST",
          body: JSON.stringify({ code: couponCode.trim(), subtotal: activeSubtotal }),
        }
      );
      if (res.isValid) {
        setAppliedCoupon(res.code);
        setDiscountAmount(res.discountAmount);
        if (isBuyNowMode && buyNowData) {
          await loadBuyNowPreview(buyNowData.variantId, buyNowData.quantity, res.code);
        }
        showToast(res.message, "success");
      } else {
        setAppliedCoupon("");
        setDiscountAmount(0);
        showToast(res.message, "error");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not validate coupon.", "error");
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponCode("");
    setAppliedCoupon("");
    setDiscountAmount(0);
    if (isBuyNowMode && buyNowData) {
      await loadBuyNowPreview(buyNowData.variantId, buyNowData.quantity);
    }
  };

  const finalPayable = isBuyNowMode
    ? buyNowPreview?.totalAmount ?? 0
    : Math.max(0, cart.subtotal - discountAmount) + cart.shippingCharge;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const digitsPhone = customerPhone.replace(/\D/g, "");
    if (digitsPhone.length < 10) {
      showToast("Please enter a valid 10-digit mobile number.", "error");
      return;
    }
    const cleanPin = pinCode.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      showToast("Please enter a valid 6-digit PIN code.", "error");
      return;
    }

    setGatewayMessage(null);
    setPendingOrderLink(null);
    setSubmitting(true);

    try {
      const order = await apiFetch<Order>("/api/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          houseFlatNumber: houseFlatNumber.trim(),
          street: street.trim(),
          area: area.trim(),
          city: city.trim(),
          state: state.trim(),
          pinCode: cleanPin,
          landmark: landmark.trim() || null,
          couponCode: appliedCoupon || null,
          notes: notes.trim() || null,
          directBuyVariantId: isBuyNowMode && buyNowData ? buyNowData.variantId : null,
          directBuyQuantity: isBuyNowMode && buyNowData ? buyNowData.quantity : null,
          saveAddress: Boolean(user && saveAddress),
        }),
      });

      const orderViewUrl = `/orders/${order.id}?orderNumber=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`;

      const rzpOrder = await apiFetch<CreateRazorpayOrderResponse>(`/api/orders/${order.id}/razorpay-order`, {
        method: "POST",
      });

      const publicRazorpayKey = rzpOrder.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";

      if (!rzpOrder.isConfigured || !rzpOrder.razorpayOrderId || !publicRazorpayKey) {
        setPendingOrderLink(orderViewUrl);
        setGatewayMessage(
          rzpOrder.setupMessage ||
            "Razorpay API credentials are not configured on the backend. Order was created in Pending state; configure Razorpay__KeyId and Razorpay__KeySecret on Render (and NEXT_PUBLIC_RAZORPAY_KEY_ID on Vercel) to accept live payments."
        );
        setSubmitting(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        showToast("Unable to load Razorpay Checkout script.", "error");
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: publicRazorpayKey,
        amount: rzpOrder.amountInPaise,
        currency: rzpOrder.currency,
        name: "MAATIRO – Pure by Nature",
        description: `Order ${rzpOrder.orderNumber}`,
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: customerName.trim(),
          email: customerEmail.trim(),
          contact: customerPhone.trim(),
        },
        theme: { color: "#344B35" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await apiFetch<Order>("/api/orders/verify-payment", {
              method: "POST",
              body: JSON.stringify({
                orderId: order.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                clearCart: !isBuyNowMode,
              }),
            });
            if (isBuyNowMode) {
              sessionStorage.removeItem("maatiro_buy_now");
            } else {
              await refreshCart();
            }
            showToast("Payment verified and order confirmed!", "success");
            router.push(
              `/orders/${verified.id}?orderNumber=${encodeURIComponent(verified.orderNumber)}&email=${encodeURIComponent(verified.customerEmail)}`
            );
          } catch (err) {
            setPendingOrderLink(orderViewUrl);
            showToast(
              err instanceof Error
                ? `${err.message} You can check your order status using Order #${order.orderNumber}.`
                : "Payment verification interrupted. Check your order status.",
              "error"
            );
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await apiFetch("/api/orders/payment-failed", {
                method: "POST",
                body: JSON.stringify({
                  orderId: order.id,
                  razorpayOrderId: rzpOrder.razorpayOrderId,
                  reason: "Payment modal dismissed by customer",
                }),
              });
            } catch {
              // ignore
            }
            showToast("Payment was cancelled.", "info");
            setSubmitting(false);
          },
        },
      });

      rzp.on("payment.failed", async (resp) => {
        try {
          await apiFetch("/api/orders/payment-failed", {
            method: "POST",
            body: JSON.stringify({
              orderId: order.id,
              razorpayOrderId: rzpOrder.razorpayOrderId,
              reason: resp?.error?.description || "Razorpay payment failed",
            }),
          });
        } catch {
          // ignore
        }
        showToast(resp?.error?.description || "Payment failed. Please try again.", "error");
        setSubmitting(false);
      });

      rzp.open();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Checkout failed.", "error");
      setSubmitting(false);
    }
  };

  if (isBuyNowMode && buyNowLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#66734B]">
        Preparing your express Buy Now checkout...
      </div>
    );
  }

  if (activeItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#344B35]">
          {isBuyNowMode ? "No Buy Now Product Selected" : "Your Cart is Empty"}
        </h1>
        <p className="text-sm text-[#66734B]">
          {isBuyNowMode
            ? "Select a product and click Buy Now to purchase immediately."
            : "Add products to your cart before proceeding to checkout."}
        </p>
        <Link href="/shop" className="inline-block rounded-full bg-[#344B35] text-white px-7 py-3 text-sm font-semibold">
          Browse Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div>
          {isBuyNowMode && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[#F3EBDD] text-[#B28A42] mb-2">
              <Zap className="w-3.5 h-3.5" /> Express Buy Now (Cart Untouched)
            </span>
          )}
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#344B35]">Checkout</h1>
        </div>
        {isBuyNowMode && cart.totalItems > 0 && (
          <Link href="/checkout" className="text-xs font-semibold text-[#66734B] hover:text-[#344B35] underline">
            Switch to Cart Checkout ({cart.totalItems} items)
          </Link>
        )}
      </div>

      {gatewayMessage && (
        <div className="mb-8 rounded-2xl bg-[#F3EBDD] border border-[#B28A42] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#344B35]">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#79583D] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Razorpay Payment Gateway Configuration Required</p>
              <p className="text-xs text-[#66734B] mt-1">{gatewayMessage}</p>
            </div>
          </div>
          {pendingOrderLink && (
            <Link
              href={pendingOrderLink}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#344B35] text-white px-5 py-2.5 text-xs font-semibold"
            >
              View Order Reference <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Left: Customer & Delivery Form */}
        <div className="lg:col-span-7 min-w-0 space-y-6">
          {savedAddresses.length > 0 && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#A8B49A]/30 space-y-3 botanical-shadow">
              <h2 className="font-serif text-xl font-semibold text-[#344B35] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#B28A42]" /> Select a Saved Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    type="button"
                    key={addr.id}
                    onClick={() => {
                      setSelectedAddressId(addr.id);
                      fillAddress(addr);
                    }}
                    className={`text-left rounded-xl p-3.5 border text-xs transition-colors ${
                      selectedAddressId === addr.id
                        ? "border-[#344B35] bg-[#F8F4E9]"
                        : "border-[#A8B49A]/40 hover:bg-[#F8F4E9]"
                    }`}
                  >
                    <p className="font-semibold text-[#344B35]">
                      {addr.fullName} {addr.isDefault ? "(Default)" : ""}
                    </p>
                    <p className="text-[#66734B] mt-1">
                      {addr.houseFlatNumber}, {addr.street}, {addr.area}, {addr.city}, {addr.state} - {addr.pinCode}
                    </p>
                    <p className="text-[#79583D] mt-1">{addr.phone}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#A8B49A]/30 space-y-4 botanical-shadow">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#344B35]">Customer Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="Full Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
              <input
                type="email"
                required
                placeholder="Email Address *"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
            </div>
            <input
              type="tel"
              required
              placeholder="Mobile Number (10 digits) *"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />

            <h2 className="font-serif text-2xl font-semibold text-[#344B35] pt-4">Delivery Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="House / Flat Number *"
                value={houseFlatNumber}
                onChange={(e) => setHouseFlatNumber(e.target.value)}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
              <input
                type="text"
                required
                placeholder="Street Address *"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
              <input
                type="text"
                required
                placeholder="Area / Locality *"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
              <input
                type="text"
                required
                placeholder="City *"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
              <input
                type="text"
                required
                placeholder="State *"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
              <input
                type="text"
                required
                maxLength={6}
                placeholder="6-Digit PIN Code *"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
            </div>
            <input
              type="text"
              placeholder="Landmark (optional)"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />
            <textarea
              rows={2}
              placeholder="Order notes / delivery instructions (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />

            {user && (
              <label className="flex items-center gap-2.5 text-sm text-[#344B35] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="accent-[#344B35] rounded"
                />
                Save this delivery address to my account for faster future checkouts
              </label>
            )}
          </div>
        </div>

        {/* Right: Order Summary & Payment */}
        <div className="lg:col-span-5 min-w-0">
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#A8B49A]/30 space-y-5 botanical-shadow sticky top-28">
            <h2 className="font-serif text-2xl font-semibold text-[#344B35]">Order Summary</h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {activeItems.map((item) => (
                <div key={item.id} className="flex items-center gap-3 text-sm border-b border-[#A8B49A]/20 pb-3">
                  <img src={resolveAssetUrl(item.imageUrl)} alt={item.productName} className="w-14 h-14 rounded-lg object-cover bg-[#F3EBDD]" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[#344B35] truncate">{item.productName}</p>
                    <p className="text-xs text-[#66734B]">
                      {item.variantName} ({item.packagingTypeName}) · ₹{item.effectiveUnitPrice.toFixed(2)}
                    </p>
                    {isBuyNowMode && buyNowData ? (
                      <div className="inline-flex items-center gap-2 mt-1.5 rounded-full border border-[#A8B49A]/40 bg-[#F8F4E9] px-2 py-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => handleBuyNowQty(buyNowData.quantity - 1)}
                          disabled={buyNowData.quantity <= 1}
                          className="p-0.5 disabled:opacity-40"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-semibold">{buyNowData.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleBuyNowQty(buyNowData.quantity + 1)}
                          disabled={buyNowData.quantity >= item.availableStock}
                          className="p-0.5 disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-[#79583D]">Qty: {item.quantity}</p>
                    )}
                  </div>
                  <p className="font-semibold text-[#344B35]">₹{item.lineTotal.toFixed(2)}</p>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Tag className="w-4 h-4 text-[#66734B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Coupon code"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] text-sm uppercase outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-xl bg-[#F3EBDD] hover:bg-[#A8B49A]/30 text-[#344B35] px-4 py-2.5 text-xs font-semibold transition-colors"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-[#344B35] bg-[#F8F4E9] px-3 py-1.5 rounded-lg">
                  <span>Applied: <strong>{appliedCoupon}</strong></span>
                  <button type="button" onClick={handleRemoveCoupon} className="text-[#79583D] hover:underline">
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2 text-sm border-t border-[#A8B49A]/25 pt-4">
              <div className="flex justify-between text-[#66734B]">
                <span>Subtotal</span>
                <span>₹{activeSubtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#344B35] font-medium">
                  <span>Discount ({appliedCoupon})</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#66734B]">
                <span>Delivery Charges</span>
                <span>{activeShipping > 0 ? `₹${activeShipping.toFixed(2)}` : "Free"}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold text-[#344B35] pt-2 border-t border-[#A8B49A]/25">
                <span>Payable Amount</span>
                <span>₹{finalPayable.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || activeHasStockIssues || activeHasUnpriced}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white py-3.5 text-sm font-semibold disabled:opacity-50 transition-colors"
            >
              <CreditCard className="w-4 h-4 text-[#B28A42]" />
              {submitting ? "Processing..." : "Place Order & Pay"}
            </button>

            <p className="text-[11px] text-[#66734B] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#B28A42]" />
              Secure Razorpay checkout (UPI, Cards &amp; Netbanking)
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto p-12 text-center text-sm text-[#66734B]">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
