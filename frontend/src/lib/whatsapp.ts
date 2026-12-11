import { Cart, Order, Product, ProductVariant } from "@/types";

export function cleanWhatsAppDigits(raw?: string | null): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function buildWhatsAppUrl(phoneNumber: string | undefined | null, message: string): string | null {
  const digits = cleanWhatsAppDigits(phoneNumber);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildProductEnquiryMessage(product: Product, variant?: ProductVariant, siteUrl?: string): string {
  const origin = siteUrl || (typeof window !== "undefined" ? window.location.origin : "");
  const productUrl = `${origin}/products/${product.slug}`;
  const packInfo = variant
    ? `${variant.variantName} (${variant.packagingTypeName}${variant.packSizeLabel ? ` · ${variant.packSizeLabel}` : ""}${variant.weightOrVolume ? ` · ${variant.weightOrVolume}` : ""})`
    : "Standard Packaging";

  return [
    `Namaste MAATIRO team,`,
    `I would like to enquire about:`,
    `• Product: ${product.name}`,
    `• Selected Pack: ${packInfo}`,
    `• Link: ${productUrl}`,
    `Please share availability, packaging, and ordering details.`,
  ].join("\n");
}

export function buildCartEnquiryMessage(cart: Cart): string {
  const lines = cart.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.productName} — ${item.variantName} (${item.packagingTypeName}) × ${item.quantity}` +
      (item.effectiveUnitPrice > 0 ? ` = ₹${item.lineTotal.toFixed(2)}` : " (Price on request)")
  );

  return [
    `Namaste MAATIRO team,`,
    `I would like to enquire about the items in my cart:`,
    ...lines,
    cart.estimatedTotal > 0 ? `Estimated Total: ₹${cart.estimatedTotal.toFixed(2)}` : "",
    `Please assist me with this order.`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildOrderEnquiryMessage(order: Order): string {
  return [
    `Namaste MAATIRO team,`,
    `I have an enquiry regarding my order:`,
    `• Order Reference: ${order.orderNumber}`,
    `• Total Amount: ₹${order.totalAmount.toFixed(2)}`,
    `• Payment Status: ${order.paymentStatus}`,
    `• Order Status: ${order.orderStatus}`,
  ].join("\n");
}
