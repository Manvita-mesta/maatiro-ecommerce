using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Services;

public interface IOrderService
{
    Task<CouponValidationResponse> ValidateCouponAsync(string code, decimal subtotal, CancellationToken ct = default);
    Task<OrderDto> CreateOrderFromCartAsync(Guid? userId, string? sessionId, CheckoutRequest req, CancellationToken ct = default);
    Task<CreateRazorpayOrderResponse> InitiatePaymentAsync(Guid orderId, Guid? userId, CancellationToken ct = default);
    Task<OrderDto> VerifyPaymentAsync(VerifyRazorpayPaymentRequest req, Guid? userId, CancellationToken ct = default);
    Task<OrderDto> RecordPaymentFailureAsync(RecordPaymentFailureRequest req, Guid? userId, CancellationToken ct = default);
    Task HandleRazorpayWebhookAsync(string rawPayload, string signature, CancellationToken ct = default);
}

public class OrderService : IOrderService
{
    private readonly MaatiroDbContext _db;
    private readonly ICartService _cartService;
    private readonly IRazorpayService _razorpay;
    private readonly IEmailService _email;
    private readonly IWhatsAppService _whatsApp;
    private readonly ILogger<OrderService> _logger;

    public OrderService(
        MaatiroDbContext db,
        ICartService cartService,
        IRazorpayService razorpay,
        IEmailService email,
        IWhatsAppService whatsApp,
        ILogger<OrderService> logger)
    {
        _db = db;
        _cartService = cartService;
        _razorpay = razorpay;
        _email = email;
        _whatsApp = whatsApp;
        _logger = logger;
    }

    public async Task<CouponValidationResponse> ValidateCouponAsync(string code, decimal subtotal, CancellationToken ct = default)
    {
        var normalized = code.Trim().ToUpperInvariant();
        var coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Code == normalized && c.IsActive, ct);
        if (coupon == null)
            return new CouponValidationResponse(false, normalized, 0m, "Coupon code not found or inactive.");

        if (coupon.ExpiresAt.HasValue && coupon.ExpiresAt.Value < DateTime.UtcNow)
            return new CouponValidationResponse(false, normalized, 0m, "This coupon has expired.");

        if (coupon.UsageLimit.HasValue && coupon.UsedCount >= coupon.UsageLimit.Value)
            return new CouponValidationResponse(false, normalized, 0m, "This coupon usage limit has been reached.");

        if (coupon.MinOrderAmount.HasValue && subtotal < coupon.MinOrderAmount.Value)
            return new CouponValidationResponse(false, normalized, 0m, $"Minimum order amount of ₹{coupon.MinOrderAmount.Value:F2} is required.");

        decimal discount = coupon.DiscountType == DiscountType.Percentage
            ? Math.Round(subtotal * (coupon.DiscountValue / 100m), 2, MidpointRounding.AwayFromZero)
            : coupon.DiscountValue;

        if (coupon.MaxDiscountAmount.HasValue && discount > coupon.MaxDiscountAmount.Value)
            discount = coupon.MaxDiscountAmount.Value;

        discount = Math.Min(discount, subtotal);
        return new CouponValidationResponse(true, normalized, discount, $"Coupon applied: ₹{discount:F2} off.");
    }

    public async Task<OrderDto> CreateOrderFromCartAsync(Guid? userId, string? sessionId, CheckoutRequest req, CancellationToken ct = default)
    {
        var cart = await _cartService.GetCartAsync(userId, sessionId, ct);
        if (cart.Items.Count == 0)
            throw new InvalidOperationException("Your shopping cart is empty.");

        if (cart.HasUnpricedItems)
            throw new InvalidOperationException("One or more items in your cart do not yet have a configured price. Please enquire on WhatsApp or configure pricing in Admin.");

        if (cart.HasStockIssues)
            throw new InvalidOperationException("One or more items exceed available stock. Please adjust quantities before checkout.");

        decimal discount = 0m;
        string? appliedCoupon = null;
        if (!string.IsNullOrWhiteSpace(req.CouponCode))
        {
            var couponCheck = await ValidateCouponAsync(req.CouponCode, cart.Subtotal, ct);
            if (!couponCheck.IsValid)
                throw new InvalidOperationException(couponCheck.Message);
            discount = couponCheck.DiscountAmount;
            appliedCoupon = couponCheck.Code;
        }

        var shipping = await _db.ShippingSettings.FirstOrDefaultAsync(ct);
        var taxableSubtotal = Math.Max(0m, cart.Subtotal - discount);
        decimal shippingCharge = 0m;
        if (shipping != null && taxableSubtotal > 0)
        {
            shippingCharge = (shipping.IsFreeShippingEnabled && taxableSubtotal >= shipping.FreeShippingThreshold)
                ? 0m
                : shipping.FlatRate;
        }

        var totalAmount = taxableSubtotal + shippingCharge;
        if (totalAmount <= 0)
            throw new InvalidOperationException("Order total must be greater than zero.");

        var orderNumber = $"MAA-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";

        var order = new Order
        {
            OrderNumber = orderNumber,
            UserId = userId,
            CustomerName = req.CustomerName.Trim(),
            CustomerEmail = req.CustomerEmail.Trim(),
            CustomerPhone = req.CustomerPhone.Trim(),
            HouseFlatNumber = req.HouseFlatNumber.Trim(),
            Street = req.Street.Trim(),
            Area = req.Area.Trim(),
            City = req.City.Trim(),
            State = req.State.Trim(),
            PinCode = req.PinCode.Trim(),
            Landmark = req.Landmark?.Trim(),
            Subtotal = cart.Subtotal,
            DiscountAmount = discount,
            ShippingCharge = shippingCharge,
            TotalAmount = totalAmount,
            CouponCode = appliedCoupon,
            OrderStatus = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Pending,
            Notes = req.Notes?.Trim()
        };

        foreach (var item in cart.Items)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = item.ProductId,
                ProductVariantId = item.ProductVariantId,
                ProductName = item.ProductName,
                VariantName = item.VariantName,
                PackagingTypeName = item.PackagingTypeName,
                PackSizeLabel = item.PackSizeLabel,
                Sku = item.Sku,
                ImageUrl = item.ImageUrl,
                UnitPrice = item.EffectiveUnitPrice,
                Quantity = item.Quantity,
                TotalPrice = item.LineTotal
            });
        }

        _db.Orders.Add(order);
        await _db.SaveChangesAsync(ct);

        return order.ToDto();
    }

    public async Task<CreateRazorpayOrderResponse> InitiatePaymentAsync(Guid orderId, Guid? userId, CancellationToken ct = default)
    {
        var order = await _db.Orders
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new KeyNotFoundException("Order not found.");

        if (order.UserId.HasValue && userId != order.UserId)
            throw new UnauthorizedAccessException("You do not have access to this order.");

        if (order.PaymentStatus == PaymentStatus.Paid)
            throw new InvalidOperationException("This order has already been paid.");

        var amountInPaise = (long)Math.Round(order.TotalAmount * 100m, MidpointRounding.AwayFromZero);

        if (!_razorpay.IsConfigured)
        {
            return new CreateRazorpayOrderResponse(
                false,
                order.Id,
                order.OrderNumber,
                null,
                null,
                amountInPaise,
                "INR",
                "Razorpay API keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured. Configure environment variables to process live UPI/Card payments."
            );
        }

        var existingCreated = order.Payments.FirstOrDefault(p => p.Status == "Created" && !string.IsNullOrEmpty(p.RazorpayOrderId));
        if (existingCreated != null)
        {
            return new CreateRazorpayOrderResponse(
                true, order.Id, order.OrderNumber, existingCreated.RazorpayOrderId,
                _razorpay.KeyId, amountInPaise, "INR", null);
        }

        var (ok, rzpOrderId, err) = await _razorpay.CreateOrderAsync(order.TotalAmount, order.OrderNumber, ct);
        if (!ok || string.IsNullOrEmpty(rzpOrderId))
        {
            throw new InvalidOperationException(err ?? "Failed to initiate Razorpay payment.");
        }

        _db.Payments.Add(new Payment
        {
            OrderId = order.Id,
            Gateway = "Razorpay",
            RazorpayOrderId = rzpOrderId,
            Amount = order.TotalAmount,
            Currency = "INR",
            Status = "Created"
        });
        await _db.SaveChangesAsync(ct);

        return new CreateRazorpayOrderResponse(true, order.Id, order.OrderNumber, rzpOrderId, _razorpay.KeyId, amountInPaise, "INR", null);
    }

    public async Task<OrderDto> VerifyPaymentAsync(VerifyRazorpayPaymentRequest req, Guid? userId, CancellationToken ct = default)
    {
        // Idempotent duplicate check
        var alreadyVerified = await _db.Payments.AnyAsync(p => p.RazorpayPaymentId == req.RazorpayPaymentId && p.Status == "Captured", ct);
        if (alreadyVerified)
        {
            var existingOrder = await LoadOrderAsync(req.OrderId, ct);
            return existingOrder.ToDto();
        }

        var order = await LoadOrderAsync(req.OrderId, ct);
        if (order.UserId.HasValue && userId != order.UserId)
            throw new UnauthorizedAccessException("You do not have access to this order.");

        if (!_razorpay.VerifyPaymentSignature(req.RazorpayOrderId, req.RazorpayPaymentId, req.RazorpaySignature))
        {
            order.PaymentStatus = PaymentStatus.Failed;
            order.OrderStatus = OrderStatus.PaymentFailed;
            order.UpdatedAt = DateTime.UtcNow;
            _db.Payments.Add(new Payment
            {
                OrderId = order.Id,
                RazorpayOrderId = req.RazorpayOrderId,
                RazorpayPaymentId = req.RazorpayPaymentId,
                RazorpaySignature = req.RazorpaySignature,
                Amount = order.TotalAmount,
                Status = "Failed",
                FailureReason = "Invalid Razorpay signature"
            });
            await _db.SaveChangesAsync(ct);
            throw new InvalidOperationException("Payment signature verification failed.");
        }

        await FinalizePaidOrderAsync(order, req.RazorpayOrderId, req.RazorpayPaymentId, req.RazorpaySignature, req.Method, null, ct);

        if (order.UserId.HasValue)
        {
            await _cartService.ClearCartAsync(order.UserId, null, ct);
        }

        try { await _email.SendOrderConfirmationAsync(order, ct); } catch (Exception ex) { _logger.LogWarning(ex, "Order confirmation email failed."); }
        try { await _whatsApp.SendOrderConfirmationAsync(order, ct); } catch (Exception ex) { _logger.LogWarning(ex, "WhatsApp confirmation failed."); }

        return (await LoadOrderAsync(order.Id, ct)).ToDto();
    }

    public async Task<OrderDto> RecordPaymentFailureAsync(RecordPaymentFailureRequest req, Guid? userId, CancellationToken ct = default)
    {
        var order = await LoadOrderAsync(req.OrderId, ct);
        if (order.UserId.HasValue && userId != order.UserId)
            throw new UnauthorizedAccessException("Unauthorized.");

        if (order.PaymentStatus != PaymentStatus.Paid)
        {
            order.PaymentStatus = PaymentStatus.Failed;
            order.OrderStatus = OrderStatus.PaymentFailed;
            order.UpdatedAt = DateTime.UtcNow;

            var payment = order.Payments.FirstOrDefault(p => p.RazorpayOrderId == req.RazorpayOrderId);
            if (payment != null)
            {
                payment.Status = "Failed";
                payment.FailureReason = req.Reason ?? "Payment cancelled or failed";
            }
            else
            {
                _db.Payments.Add(new Payment
                {
                    OrderId = order.Id,
                    RazorpayOrderId = req.RazorpayOrderId,
                    Amount = order.TotalAmount,
                    Status = "Failed",
                    FailureReason = req.Reason ?? "Payment cancelled or failed"
                });
            }
            await _db.SaveChangesAsync(ct);
        }

        return order.ToDto();
    }

    public async Task HandleRazorpayWebhookAsync(string rawPayload, string signature, CancellationToken ct = default)
    {
        if (!_razorpay.VerifyWebhookSignature(rawPayload, signature))
            throw new UnauthorizedAccessException("Invalid Razorpay webhook signature.");

        using var doc = System.Text.Json.JsonDocument.Parse(rawPayload);
        var eventType = doc.RootElement.GetProperty("event").GetString();
        if (eventType == "payment.captured")
        {
            var entity = doc.RootElement.GetProperty("payload").GetProperty("payment").GetProperty("entity");
            var rzpOrderId = entity.GetProperty("order_id").GetString();
            var rzpPaymentId = entity.GetProperty("id").GetString();
            var method = entity.TryGetProperty("method", out var mProp) ? mProp.GetString() : null;

            if (!string.IsNullOrEmpty(rzpOrderId) && !string.IsNullOrEmpty(rzpPaymentId))
            {
                var payment = await _db.Payments
                    .Include(p => p.Order)
                        .ThenInclude(o => o.Items)
                    .FirstOrDefaultAsync(p => p.RazorpayOrderId == rzpOrderId, ct);

                if (payment != null && payment.Order.PaymentStatus != PaymentStatus.Paid)
                {
                    await FinalizePaidOrderAsync(payment.Order, rzpOrderId, rzpPaymentId, signature, method, rawPayload, ct);
                }
            }
        }
    }

    private async Task FinalizePaidOrderAsync(
        Order order,
        string rzpOrderId,
        string rzpPaymentId,
        string signature,
        string? method,
        string? rawWebhook,
        CancellationToken ct)
    {
        using var tx = await _db.Database.BeginTransactionAsync(ct);

        // Verify & deduct stock atomically
        foreach (var item in order.Items)
        {
            var inv = await _db.Inventories.FirstOrDefaultAsync(i => i.ProductVariantId == item.ProductVariantId, ct);
            if (inv == null || inv.StockQuantity < item.Quantity)
            {
                throw new InvalidOperationException($"Insufficient inventory for {item.ProductName} ({item.VariantName}).");
            }
            inv.StockQuantity -= item.Quantity;
            inv.UpdatedAt = DateTime.UtcNow;
            _db.InventoryTransactions.Add(new InventoryTransaction
            {
                InventoryId = inv.Id,
                QuantityChange = -item.Quantity,
                BalanceAfter = inv.StockQuantity,
                Reason = "OrderPlaced",
                ReferenceId = order.OrderNumber
            });
        }

        if (!string.IsNullOrWhiteSpace(order.CouponCode))
        {
            var coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Code == order.CouponCode, ct);
            if (coupon != null) coupon.UsedCount += 1;
        }

        var payment = await _db.Payments.FirstOrDefaultAsync(p => p.OrderId == order.Id && p.RazorpayOrderId == rzpOrderId, ct);
        if (payment == null)
        {
            payment = new Payment { OrderId = order.Id, RazorpayOrderId = rzpOrderId, Amount = order.TotalAmount };
            _db.Payments.Add(payment);
        }

        payment.RazorpayPaymentId = rzpPaymentId;
        payment.RazorpaySignature = signature;
        payment.Status = "Captured";
        payment.Method = method;
        payment.RawWebhookPayload = rawWebhook;
        payment.VerifiedAt = DateTime.UtcNow;

        order.PaymentStatus = PaymentStatus.Paid;
        order.OrderStatus = OrderStatus.Confirmed;
        order.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
    }

    private async Task<Order> LoadOrderAsync(Guid orderId, CancellationToken ct)
    {
        return await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new KeyNotFoundException("Order not found.");
    }
}
