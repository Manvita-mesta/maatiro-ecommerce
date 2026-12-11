using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;

namespace Maatiro.Api.Services;

public static class MappingExtensions
{
    public static ProductDto ToDto(this Product p)
    {
        var approvedReviews = p.Reviews.Where(r => r.IsApproved).ToList();
        return new ProductDto(
            p.Id,
            p.CategoryId,
            p.Category?.Name ?? string.Empty,
            p.Category?.Slug ?? string.Empty,
            p.Name,
            p.Slug,
            p.ShortDescription,
            p.Description,
            p.Ingredients,
            p.UsageInstructions,
            p.AdditionalInfo,
            p.IsFeatured,
            p.IsActive,
            approvedReviews.Count > 0 ? Math.Round(approvedReviews.Average(r => r.Rating), 1) : 0,
            approvedReviews.Count,
            p.Images.OrderBy(i => i.DisplayOrder).Select(i => new ProductImageDto(
                i.Id, i.ImageUrl, i.AltText, i.ImageType, i.DisplayOrder, i.IsPrimary)).ToList(),
            p.Variants.OrderByDescending(v => v.IsDefault).ThenBy(v => v.UnitsPerPack).Select(v =>
            {
                var stock = v.Inventory?.StockQuantity ?? 0;
                return new ProductVariantDto(
                    v.Id,
                    v.PackagingTypeId,
                    v.PackagingType?.Name ?? "Other",
                    v.VariantName,
                    v.PackSizeLabel,
                    v.WeightOrVolume,
                    v.UnitsPerPack,
                    v.NumberOfItems,
                    v.Price,
                    v.DiscountedPrice,
                    v.Sku,
                    v.PackagingImageUrl,
                    v.IsDefault,
                    v.IsActive,
                    stock,
                    stock > 0
                );
            }).ToList(),
            p.CreatedAt
        );
    }

    public static OrderDto ToDto(this Order o)
    {
        return new OrderDto(
            o.Id,
            o.OrderNumber,
            o.CustomerName,
            o.CustomerEmail,
            o.CustomerPhone,
            o.HouseFlatNumber,
            o.Street,
            o.Area,
            o.City,
            o.State,
            o.PinCode,
            o.Landmark,
            o.Subtotal,
            o.DiscountAmount,
            o.ShippingCharge,
            o.TotalAmount,
            o.CouponCode,
            o.OrderStatus.ToString(),
            o.PaymentStatus.ToString(),
            o.TrackingNumber,
            o.ShippingCarrier,
            o.Notes,
            o.Items.Select(i => new OrderItemDto(
                i.Id, i.ProductId, i.ProductVariantId, i.ProductName, i.VariantName,
                i.PackagingTypeName, i.PackSizeLabel, i.Sku, i.ImageUrl,
                i.UnitPrice, i.Quantity, i.TotalPrice)).ToList(),
            o.Payments.OrderByDescending(p => p.CreatedAt).Select(p => new PaymentDto(
                p.Id, p.Gateway, p.RazorpayOrderId, p.RazorpayPaymentId, p.Amount,
                p.Currency, p.Status, p.Method, p.FailureReason, p.CreatedAt, p.VerifiedAt)).ToList(),
            o.CreatedAt,
            o.UpdatedAt
        );
    }
}
