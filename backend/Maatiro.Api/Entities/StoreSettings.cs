namespace Maatiro.Api.Entities;

public class ShippingSettings
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public decimal FlatRate { get; set; }
    public decimal FreeShippingThreshold { get; set; }
    public bool IsFreeShippingEnabled { get; set; }
    public string? EstimatedDeliveryDays { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class StoreSettings
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string BrandName { get; set; } = "MAATIRO";
    public string Tagline { get; set; } = "PURE BY NATURE";
    public string AnnouncementText { get; set; } = "Rooted in Nature. Crafted with Care.";
    public string HeroHeading { get; set; } = "Nature's Goodness, Crafted for You.";
    public string HeroSubheading { get; set; } = "Discover the beauty of nature through thoughtfully crafted herbal soaps and natural products.";
    public string? HeroImageUrl { get; set; } = "/images/brand/brand-book.jpg";
    public string PromotionalBannerTitle { get; set; } = "Traditional Herbal Soap Collection";
    public string PromotionalBannerSubtitle { get; set; } = "Thoughtfully crafted botanical bars inspired by time-honoured natural ingredients.";
    public string? PromotionalBannerImageUrl { get; set; } = "/images/banners/ubtan-promo.jpg";
    public string BrandStoryHeading { get; set; } = "Rooted in Nature, Made with Care.";
    public string BrandStoryContent { get; set; } = "A celebration of simple ingredients, thoughtful craft and everyday rituals.";
    public string BusinessAddress { get; set; } = "3W43+7G3, Nai Abadi, Rakesh Jain Colony, Kankroli, Rajsamand, Rajasthan 313324, India";
    public string BusinessHours { get; set; } = "Open 24 hours";
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }
    public string? WhatsAppNumber { get; set; }
    public string InstagramHandle { get; set; } = "@maatiro.official";
    public string InstagramUrl { get; set; } = "https://www.instagram.com/maatiro.official/";
    public string? GoogleMapsEmbedUrl { get; set; }
    public bool IsWhatsAppCloudEnabled { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
