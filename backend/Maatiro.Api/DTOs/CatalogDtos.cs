namespace Maatiro.Api.DTOs;

public record CategoryDto(
    Guid Id,
    string Name,
    string Slug,
    string Description,
    string? ImageUrl,
    int DisplayOrder,
    int ProductCount
);

public record PackagingTypeDto(
    Guid Id,
    string Name,
    string? Description,
    string? IconKey
);

public record ProductImageDto(
    Guid Id,
    string ImageUrl,
    string? AltText,
    string ImageType,
    int DisplayOrder,
    bool IsPrimary
);

public record ProductVariantDto(
    Guid Id,
    Guid PackagingTypeId,
    string PackagingTypeName,
    string VariantName,
    string? PackSizeLabel,
    string? WeightOrVolume,
    int UnitsPerPack,
    int NumberOfItems,
    decimal? Price,
    decimal? DiscountedPrice,
    string Sku,
    string? PackagingImageUrl,
    bool IsDefault,
    bool IsActive,
    int StockQuantity,
    bool InStock
);

public record ProductDto(
    Guid Id,
    Guid CategoryId,
    string CategoryName,
    string CategorySlug,
    string Name,
    string Slug,
    string? ShortDescription,
    string? Description,
    string? Ingredients,
    string? UsageInstructions,
    string? AdditionalInfo,
    bool IsFeatured,
    bool IsActive,
    double AverageRating,
    int ReviewCount,
    List<ProductImageDto> Images,
    List<ProductVariantDto> Variants,
    DateTime CreatedAt
);

public record ProductQueryParams(
    string? Category = null,
    string? Packaging = null,
    string? Search = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    bool? InStock = null,
    bool? Featured = null,
    string? Sort = "newest",
    int Page = 1,
    int PageSize = 12
);

public record PagedResult<T>(
    List<T> Items,
    int TotalCount,
    int Page,
    int PageSize,
    int TotalPages
);

public record ReviewDto(
    Guid Id,
    Guid ProductId,
    string AuthorName,
    int Rating,
    string? Title,
    string Comment,
    bool IsVerifiedPurchase,
    bool IsApproved,
    DateTime CreatedAt
);

public record CreateReviewRequest(
    string AuthorName,
    int Rating,
    string? Title,
    string Comment
);
