using System.ComponentModel.DataAnnotations;

namespace Maatiro.Api.DTOs;

public record CheckoutRequest(
    [Required, MaxLength(120)] string CustomerName,
    [Required, EmailAddress] string CustomerEmail,
    [Required, MaxLength(20)] string CustomerPhone,
    [Required] string HouseFlatNumber,
    [Required] string Street,
    [Required] string Area,
    [Required] string City,
    [Required] string State,
    [Required] string PinCode,
    string? Landmark,
    string? CouponCode,
    string? Notes,
    Guid? DirectBuyVariantId = null,
    int? DirectBuyQuantity = null,
    bool SaveAddress = false
);

public record BuyNowPreviewRequest(
    [Required] Guid ProductVariantId,
    [Range(1, 99)] int Quantity = 1,
    string? CouponCode = null
);

public record CheckoutPreviewResponse(
    List<CartItemDto> Items,
    int TotalItems,
    decimal Subtotal,
    decimal DiscountAmount,
    decimal ShippingCharge,
    decimal TotalAmount,
    string? CouponCode,
    string? CouponMessage,
    string? EstimatedDeliveryDays,
    bool HasUnpricedItems,
    bool HasStockIssues
);

public record ValidateCouponRequest(string Code, decimal Subtotal);

public record CouponValidationResponse(
    bool IsValid,
    string Code,
    decimal DiscountAmount,
    string Message
);

public record OrderItemDto(
    Guid Id,
    Guid ProductId,
    Guid ProductVariantId,
    string ProductName,
    string VariantName,
    string PackagingTypeName,
    string? PackSizeLabel,
    string Sku,
    string? ImageUrl,
    decimal UnitPrice,
    int Quantity,
    decimal TotalPrice
);

public record PaymentDto(
    Guid Id,
    string Gateway,
    string? RazorpayOrderId,
    string? RazorpayPaymentId,
    decimal Amount,
    string Currency,
    string Status,
    string? Method,
    string? FailureReason,
    DateTime CreatedAt,
    DateTime? VerifiedAt
);

public record OrderDto(
    Guid Id,
    string OrderNumber,
    string CustomerName,
    string CustomerEmail,
    string CustomerPhone,
    string HouseFlatNumber,
    string Street,
    string Area,
    string City,
    string State,
    string PinCode,
    string? Landmark,
    decimal Subtotal,
    decimal DiscountAmount,
    decimal ShippingCharge,
    decimal TotalAmount,
    string? CouponCode,
    string OrderStatus,
    string PaymentStatus,
    string? TrackingNumber,
    string? ShippingCarrier,
    string? Notes,
    List<OrderItemDto> Items,
    List<PaymentDto> Payments,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record CreateRazorpayOrderResponse(
    bool IsConfigured,
    Guid OrderId,
    string OrderNumber,
    string? RazorpayOrderId,
    string? KeyId,
    long AmountInPaise,
    string Currency,
    string? SetupMessage
);

public record VerifyRazorpayPaymentRequest(
    [Required] Guid OrderId,
    [Required] string RazorpayOrderId,
    [Required] string RazorpayPaymentId,
    [Required] string RazorpaySignature,
    string? Method = null,
    bool ClearCart = true
);

public record RecordPaymentFailureRequest(
    [Required] Guid OrderId,
    string? RazorpayOrderId,
    string? Reason
);
