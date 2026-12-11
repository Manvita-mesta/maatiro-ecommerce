using System.ComponentModel.DataAnnotations;

namespace Maatiro.Api.DTOs;

public record CartItemDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    string ProductSlug,
    Guid ProductVariantId,
    string VariantName,
    string PackagingTypeName,
    string? PackSizeLabel,
    string? WeightOrVolume,
    int NumberOfItems,
    string Sku,
    string? ImageUrl,
    decimal? UnitPrice,
    decimal? DiscountedPrice,
    decimal EffectiveUnitPrice,
    decimal LineTotal,
    int Quantity,
    int AvailableStock
);

public record CartDto(
    Guid Id,
    List<CartItemDto> Items,
    int TotalItems,
    decimal Subtotal,
    decimal ShippingCharge,
    decimal EstimatedTotal,
    bool HasUnpricedItems,
    bool HasStockIssues
);

public record AddToCartRequest(
    [Required] Guid ProductVariantId,
    [Range(1, 99)] int Quantity = 1
);

public record UpdateCartItemRequest(
    [Range(1, 99)] int Quantity,
    Guid? NewProductVariantId = null
);

public record WishlistItemDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    string ProductSlug,
    string? ImageUrl,
    Guid? ProductVariantId,
    string? VariantName,
    string? PackagingTypeName,
    decimal? Price,
    decimal? DiscountedPrice,
    bool InStock,
    DateTime CreatedAt
);

public record AddToWishlistRequest(
    [Required] Guid ProductId,
    Guid? ProductVariantId = null
);
