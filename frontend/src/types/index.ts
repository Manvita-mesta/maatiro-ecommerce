export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  roles: string[];
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserProfile;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  houseFlatNumber: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  landmark?: string;
  isDefault: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  displayOrder: number;
  productCount: number;
  isActive?: boolean;
}

export interface PackagingType {
  id: string;
  name: string;
  description?: string;
  iconKey?: string;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  altText?: string;
  imageType: string;
  displayOrder: number;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  packagingTypeId: string;
  packagingTypeName: string;
  variantName: string;
  packSizeLabel?: string;
  weightOrVolume?: string;
  unitsPerPack: number;
  numberOfItems: number;
  price?: number | null;
  discountedPrice?: number | null;
  sku: string;
  packagingImageUrl?: string;
  isDefault: boolean;
  isActive: boolean;
  stockQuantity: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  ingredients?: string;
  usageInstructions?: string;
  additionalInfo?: string;
  isFeatured: boolean;
  isActive: boolean;
  averageRating: number;
  reviewCount: number;
  images: ProductImage[];
  variants: ProductVariant[];
  createdAt: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productVariantId: string;
  variantName: string;
  packagingTypeName: string;
  packSizeLabel?: string;
  weightOrVolume?: string;
  numberOfItems: number;
  sku: string;
  imageUrl?: string;
  unitPrice?: number | null;
  discountedPrice?: number | null;
  effectiveUnitPrice: number;
  lineTotal: number;
  quantity: number;
  availableStock: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  shippingCharge: number;
  estimatedTotal: number;
  hasUnpricedItems: boolean;
  hasStockIssues: boolean;
}

export interface CheckoutPreview {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  discountAmount: number;
  shippingCharge: number;
  totalAmount: number;
  couponCode?: string | null;
  couponMessage?: string | null;
  estimatedDeliveryDays?: string | null;
  hasUnpricedItems: boolean;
  hasStockIssues: boolean;
}

export interface WishlistItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl?: string;
  productVariantId?: string;
  variantName?: string;
  packagingTypeName?: string;
  price?: number | null;
  discountedPrice?: number | null;
  inStock: boolean;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productVariantId: string;
  productName: string;
  variantName: string;
  packagingTypeName: string;
  packSizeLabel?: string;
  sku: string;
  imageUrl?: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
}

export interface Payment {
  id: string;
  gateway: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  failureReason?: string;
  createdAt: string;
  verifiedAt?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  houseFlatNumber: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  landmark?: string;
  subtotal: number;
  discountAmount: number;
  shippingCharge: number;
  totalAmount: number;
  couponCode?: string;
  orderStatus: string;
  paymentStatus: string;
  trackingNumber?: string;
  shippingCarrier?: string;
  notes?: string;
  items: OrderItem[];
  payments: Payment[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  id?: string;
  brandName: string;
  tagline: string;
  announcementText: string;
  heroHeading: string;
  heroSubheading: string;
  heroImageUrl?: string;
  promotionalBannerTitle: string;
  promotionalBannerSubtitle: string;
  promotionalBannerImageUrl?: string;
  brandStoryHeading: string;
  brandStoryContent: string;
  businessAddress: string;
  businessHours: string;
  contactEmail?: string;
  contactPhone?: string;
  whatsAppNumber?: string;
  instagramHandle: string;
  instagramUrl: string;
  googleMapsEmbedUrl?: string;
  isWhatsAppCloudEnabled: boolean;
}

export interface ShippingSettings {
  id?: string;
  flatRate: number;
  freeShippingThreshold: number;
  isFreeShippingEnabled: boolean;
  estimatedDeliveryDays?: string;
}

export interface CreateRazorpayOrderResponse {
  isConfigured: boolean;
  orderId: string;
  orderNumber: string;
  razorpayOrderId?: string;
  keyId?: string;
  amountInPaise: number;
  currency: string;
  setupMessage?: string;
}

export interface AdminDashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  totalProducts: number;
  pendingOrders: number;
  lowStockProducts: number;
  unpricedVariants: number;
  recentOrders: Order[];
}
