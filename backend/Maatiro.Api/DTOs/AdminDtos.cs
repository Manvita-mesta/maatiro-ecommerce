using System.ComponentModel.DataAnnotations;

namespace Maatiro.Api.DTOs;

public record AdminDashboardStatsDto(
    int TotalOrders,
    decimal TotalRevenue,
    int TotalCustomers,
    int TotalProducts,
    int PendingOrders,
    int LowStockProducts,
    int UnpricedVariants,
    List<OrderDto> RecentOrders
);

public record UpsertProductRequest(
    [Required] Guid CategoryId,
    [Required, MaxLength(200)] string Name,
    string? Slug,
    string? ShortDescription,
    string? Description,
    string? Ingredients,
    string? UsageInstructions,
    string? AdditionalInfo,
    bool IsFeatured,
    bool IsActive,
    List<UpsertProductImageDto> Images,
    List<UpsertProductVariantDto> Variants
);

public record UpsertProductImageDto(
    Guid? Id,
    [Required] string ImageUrl,
    string? AltText,
    string ImageType = "Product",
    int DisplayOrder = 1,
    bool IsPrimary = false
);

public record UpsertProductVariantDto(
    Guid? Id,
    [Required] Guid PackagingTypeId,
    [Required] string VariantName,
    string? PackSizeLabel,
    string? WeightOrVolume,
    int UnitsPerPack = 1,
    int NumberOfItems = 1,
    decimal? Price = null,
    decimal? DiscountedPrice = null,
    [Required] string Sku = "",
    string? PackagingImageUrl = null,
    bool IsDefault = false,
    bool IsActive = true,
    int StockQuantity = 0,
    int LowStockThreshold = 5
);

public record AdjustInventoryRequest(
    [Required] Guid ProductVariantId,
    int NewStockQuantity,
    int? LowStockThreshold,
    string Reason = "ManualAdjustment"
);

public record UpdateOrderStatusRequest(
    [Required] string OrderStatus,
    string? TrackingNumber,
    string? ShippingCarrier,
    string? Notes
);

public record UpsertCouponRequest(
    [Required] string Code,
    string? Description,
    string DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    decimal? MaxDiscountAmount,
    int? UsageLimit,
    DateTime? ExpiresAt,
    bool IsActive
);

public record UpsertCategoryRequest(
    [Required] string Name,
    string? Slug,
    [Required] string Description,
    string? ImageUrl,
    int DisplayOrder,
    bool IsActive
);

public record UpdateShippingSettingsRequest(
    decimal FlatRate,
    decimal FreeShippingThreshold,
    bool IsFreeShippingEnabled,
    string? EstimatedDeliveryDays
);

public record UpdateStoreSettingsRequest(
    string BrandName,
    string Tagline,
    string AnnouncementText,
    string HeroHeading,
    string HeroSubheading,
    string? HeroImageUrl,
    string PromotionalBannerTitle,
    string PromotionalBannerSubtitle,
    string? PromotionalBannerImageUrl,
    string BrandStoryHeading,
    string BrandStoryContent,
    string BusinessAddress,
    string BusinessHours,
    string? ContactEmail,
    string? ContactPhone,
    string? WhatsAppNumber,
    string InstagramHandle,
    string InstagramUrl,
    string? GoogleMapsEmbedUrl,
    bool IsWhatsAppCloudEnabled
);

public record NewsletterSubscribeRequest([Required, EmailAddress] string Email);

public record ContactMessageRequest(
    [Required, MaxLength(120)] string Name,
    [Required, EmailAddress] string Email,
    string? Phone,
    [Required, MaxLength(200)] string Subject,
    [Required, MaxLength(3000)] string Message
);
