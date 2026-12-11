namespace Maatiro.Api.Entities;

public class ProductVariant
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public Guid PackagingTypeId { get; set; }
    public PackagingType PackagingType { get; set; } = null!;

    public string VariantName { get; set; } = string.Empty; // e.g., "Single Soap Pack", "Pack of 2", "Glass Jar"
    public string? PackSizeLabel { get; set; } // e.g., "1 Soap Bar", "2 Soap Bars", "250 g", "500 ml"
    public string? WeightOrVolume { get; set; } // e.g., "100g", "250g", "500ml" (configurable)
    public int UnitsPerPack { get; set; } = 1;
    public int NumberOfItems { get; set; } = 1;
    public decimal? Price { get; set; } // Nullable until configured by admin
    public decimal? DiscountedPrice { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string? PackagingImageUrl { get; set; }
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Inventory? Inventory { get; set; }
}
