using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Services;

public interface IOrderService
{
    Task<CouponValidationResponse> ValidateCouponAsync(string code, decimal subtotal, CancellationToken ct = default);
    Task<CheckoutPreviewResponse> GetBuyNowPreviewAsync(BuyNowPreviewRequest req, CancellationToken ct = default);
    Task<OrderDto> CreateOrderFromCartAsync(Guid? userId, string? sessionId, CheckoutRequest req, CancellationToken ct = default);
    Task<CreateRazorpayOrderResponse> InitiatePaymentAsync(Guid orderId, Guid? userId, CancellationToken ct = default);
    Task<OrderDto> VerifyPaymentAsync(VerifyRazorpayPaymentRequest req, Guid? userId, string? sessionId, CancellationToken ct = default);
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

    public async Task<CheckoutPreviewResponse> GetBuyNowPreviewAsync(BuyNowPreviewRequest req, CancellationToken ct = default)
    {
        if (req.Quantity < 1 || req.Quantity > 99)
            throw new InvalidOperationException("Quantity must be between 1 and 99.");

        var item = await BuildDirectBuyItemAsync(req.ProductVariantId, req.Quantity, ct);
        var hasUnpriced = !item.UnitPrice.HasValue || item.UnitPrice.Value <= 0;
        var hasStockIssues = item.AvailableStock < req.Quantity;
        var subtotal = item.LineTotal;

        decimal discount = 0m;
        string? appliedCoupon = null;
        string? couponMsg = null;
        if (!string.IsNullOrWhiteSpace(req.CouponCode))
        {
            var check = await ValidateCouponAsync(req.CouponCode, subtotal, ct);
            couponMsg = check.Message;
            if (check.IsValid)
            {
                discount = check.DiscountAmount;
                appliedCoupon = check.Code;
            }
        }

        var shipping = await _db.ShippingSettings.AsNoTracking().FirstOrDefaultAsync(ct);
        var taxableSubtotal = Math.Max(0m, subtotal - discount);
        decimal shippingCharge = 0m;
        if (shipping != null && taxableSubtotal > 0)
        {
            shippingCharge = (shipping.IsFreeShippingEnabled && taxableSubtotal >= shipping.FreeShippingThreshold)
                ? 0m
                : shipping.FlatRate;
        }

        return new CheckoutPreviewResponse(
            new List<CartItemDto> { item },
            req.Quantity,
            subtotal,
            discount,
            shippingCharge,
            taxableSubtotal + shippingCharge,
            appliedCoupon,
            couponMsg,
            shipping?.EstimatedDeliveryDays,
            hasUnpriced,
            hasStockIssues
        );
    }

    public async Task<OrderDto> CreateOrderFromCartAsync(Guid? userId, string? sessionId, CheckoutRequest req, CancellationToken ct = default)
    {
        List<CartItemDto> lineItems;
        decimal subtotal;

        if (req.DirectBuyVariantId.HasValue)
        {
            var qty = req.DirectBuyQuantity ?? 1;
            if (qty < 1 || qty > 99)
                throw new InvalidOperationException("Quantity must be between 1 and 99.");

            var directItem = await BuildDirectBuyItemAsync(req.DirectBuyVariantId.Value, qty, ct);
            if (!directItem.UnitPrice.HasValue || directItem.UnitPrice.Value <= 0)
                throw new InvalidOperationException("Selected product does not yet have a configured price.");
            if (directItem.AvailableStock < qty)
                throw new InvalidOperationException($"Only {directItem.AvailableStock} units are available in stock.");

            lineItems = new List<CartItemDto> { directItem };
            subtotal = directItem.LineTotal;
        }
        else
        {
            var cart = await _cartService.GetCartAsync(userId, sessionId, ct);
            if (cart.Items.Count == 0)
                throw new InvalidOperationException("Your shopping cart is empty.");

            if (cart.HasUnpricedItems)
                throw new InvalidOperationException("One or more items in your cart do not yet have a configured price. Please enquire on WhatsApp or configure pricing in Admin.");

            if (cart.HasStockIssues)
                throw new InvalidOperationException("One or more items exceed available stock. Please adjust quantities before checkout.");

            lineItems = cart.Items;
            subtotal = cart.Subtotal;
        }

        decimal discount = 0m;
        string? appliedCoupon = null;
        if (!string.IsNullOrWhiteSpace(req.CouponCode))
        {
            var couponCheck = await ValidateCouponAsync(req.CouponCode, subtotal, ct);
            if (!couponCheck.IsValid)
                throw new InvalidOperationException(couponCheck.Message);
            discount = couponCheck.DiscountAmount;
            appliedCoupon = couponCheck.Code;
        }

        var shipping = await _db.ShippingSettings.FirstOrDefaultAsync(ct);
        var taxableSubtotal = Math.Max(0m, subtotal - discount);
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
            Subtotal = subtotal,
            DiscountAmount = discount,
            ShippingCharge = shippingCharge,
            TotalAmount = totalAmount,
            CouponCode = appliedCoupon,
            OrderStatus = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Pending,
            Notes = req.Notes?.Trim()
        };

        foreach (var item in lineItems)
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

        if (userId.HasValue && req.SaveAddress)
        {
            var existingAddresses = await _db.Addresses.Where(a => a.UserId == userId.Value).ToListAsync(ct);
            var alreadySaved = existingAddresses.Any(a =>
                string.Equals(a.HouseFlatNumber, order.HouseFlatNumber, StringComparison.OrdinalIgnoreCase) &&
                string.Equals(a.Street, order.Street, StringComparison.OrdinalIgnoreCase) &&
                string.Equals(a.PinCode, order.PinCode, StringComparison.OrdinalIgnoreCase));

            if (!alreadySaved)
            {
                _db.Addresses.Add(new Address
                {
                    UserId = userId.Value,
                    FullName = order.CustomerName,
                    Phone = order.CustomerPhone,
                    HouseFlatNumber = order.HouseFlatNumber,
                    Street = order.Street,
                    Area = order.Area,
                    City = order.City,
                    State = order.State,
                    PinCode = order.PinCode,
                    Landmark = order.Landmark,
                    IsDefault = existingAddresses.Count == 0
                });
            }
        }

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
                "Razorpay API keys (Razorpay__KeyId and Razorpay__KeySecret) are not configured. Configure environment variables to process live UPI/Card payments."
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

    public async Task<OrderDto> VerifyPaymentAsync(VerifyRazorpayPaymentRequest req, Guid? userId, string? sessionId, CancellationToken ct = default)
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

        if (string.IsNullOrWhiteSpace(req.RazorpayOrderId) ||
            !order.Payments.Any(p => p.RazorpayOrderId == req.RazorpayOrderId))
            throw new InvalidOperationException("Payment order reference does not match this order.");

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

        var finalizedNow = await FinalizePaidOrderAsync(order, req.RazorpayOrderId, req.RazorpayPaymentId, req.RazorpaySignature, req.Method, null, ct);

        if (finalizedNow)
        {
            if (req.ClearCart)
            {
                await _cartService.ClearCartAsync(order.UserId, sessionId, ct);
            }

            try { await _email.SendOrderConfirmationAsync(order, ct); } catch (Exception ex) { _logger.LogWarning(ex, "Order confirmation email failed."); }
            try { await _whatsApp.SendOrderConfirmationAsync(order, ct); } catch (Exception ex) { _logger.LogWarning(ex, "WhatsApp confirmation failed."); }
        }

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

        System.Text.Json.JsonDocument doc;
        try
        {
            doc = System.Text.Json.JsonDocument.Parse(rawPayload);
        }
        catch (System.Text.Json.JsonException)
        {
            throw new InvalidOperationException("Invalid Razorpay webhook JSON payload.");
        }

        using (doc)
        {
            var root = doc.RootElement;
            var eventType = root.TryGetProperty("event", out var evProp) ? evProp.GetString() : null;
            if (string.IsNullOrWhiteSpace(eventType)) return;

            if (!root.TryGetProperty("payload", out var payloadEl) ||
                !payloadEl.TryGetProperty("payment", out var payEl) ||
                !payEl.TryGetProperty("entity", out var entity))
            {
                return;
            }

            var rzpOrderId = entity.TryGetProperty("order_id", out var oidProp) ? oidProp.GetString() : null;
            var rzpPaymentId = entity.TryGetProperty("id", out var pidProp) ? pidProp.GetString() : null;
            var method = entity.TryGetProperty("method", out var mProp) ? mProp.GetString() : null;

            if (string.IsNullOrWhiteSpace(rzpOrderId)) return;

            if (eventType == "payment.captured" && !string.IsNullOrWhiteSpace(rzpPaymentId))
            {
                // Idempotent duplicate webhook guard
                var alreadyCaptured = await _db.Payments.AnyAsync(
                    p => p.RazorpayPaymentId == rzpPaymentId && p.Status == "Captured", ct);
                if (alreadyCaptured) return;

                var payment = await _db.Payments
                    .Include(p => p.Order)
                        .ThenInclude(o => o.Items)
                    .FirstOrDefaultAsync(p => p.RazorpayOrderId == rzpOrderId, ct);

                if (payment != null && payment.Order.PaymentStatus != PaymentStatus.Paid)
                {
                    var finalizedNow = await FinalizePaidOrderAsync(payment.Order, rzpOrderId, rzpPaymentId, signature, method, rawPayload, ct);
                    if (finalizedNow)
                    {
                        if (payment.Order.UserId.HasValue)
                        {
                            await _cartService.ClearCartAsync(payment.Order.UserId, null, ct);
                        }
                        try { await _email.SendOrderConfirmationAsync(payment.Order, ct); } catch (Exception ex) { _logger.LogWarning(ex, "Webhook order confirmation email failed."); }
                        try { await _whatsApp.SendOrderConfirmationAsync(payment.Order, ct); } catch (Exception ex) { _logger.LogWarning(ex, "Webhook WhatsApp confirmation failed."); }
                    }
                }
            }
            else if (eventType == "payment.failed")
            {
                var reason = entity.TryGetProperty("error_description", out var errProp) ? errProp.GetString() : "Razorpay payment failed";
                var payment = await _db.Payments
                    .Include(p => p.Order)
                    .FirstOrDefaultAsync(p => p.RazorpayOrderId == rzpOrderId, ct);

                if (payment != null && payment.Order.PaymentStatus != PaymentStatus.Paid)
                {
                    payment.Order.PaymentStatus = PaymentStatus.Failed;
                    payment.Order.OrderStatus = OrderStatus.PaymentFailed;
                    payment.Order.UpdatedAt = DateTime.UtcNow;
                    payment.Status = "Failed";
                    payment.FailureReason = reason;
                    payment.RawWebhookPayload = rawPayload;
                    await _db.SaveChangesAsync(ct);
                }
            }
        }
    }

    private async Task<bool> FinalizePaidOrderAsync(
        Order order,
        string rzpOrderId,
        string rzpPaymentId,
        string signature,
        string? method,
        string? rawWebhook,
        CancellationToken ct)
    {
        using var tx = await _db.Database.BeginTransactionAsync(ct);

        // Atomic conditional update prevents double stock deduction if verify-payment & webhook run concurrently
        var claimed = await _db.Orders
            .Where(o => o.Id == order.Id && o.PaymentStatus != PaymentStatus.Paid)
            .ExecuteUpdateAsync(s => s
                .SetProperty(o => o.PaymentStatus, PaymentStatus.Paid)
                .SetProperty(o => o.OrderStatus, OrderStatus.Confirmed)
                .SetProperty(o => o.UpdatedAt, DateTime.UtcNow), ct);

        if (claimed == 0)
        {
            await tx.RollbackAsync(ct);
            return false;
        }

        // Verify & deduct stock atomically within the same transaction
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
        payment.Method = method ?? payment.Method;
        payment.RawWebhookPayload = rawWebhook ?? payment.RawWebhookPayload;
        payment.VerifiedAt = DateTime.UtcNow;

        order.PaymentStatus = PaymentStatus.Paid;
        order.OrderStatus = OrderStatus.Confirmed;
        order.UpdatedAt = DateTime.UtcNow;
        _db.Entry(order).State = EntityState.Unchanged;

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return true;
    }

    private async Task<CartItemDto> BuildDirectBuyItemAsync(Guid variantId, int quantity, CancellationToken ct)
    {
        var v = await _db.ProductVariants
            .AsNoTracking()
            .Include(x => x.Product).ThenInclude(p => p.Images)
            .Include(x => x.PackagingType)
            .Include(x => x.Inventory)
            .FirstOrDefaultAsync(x => x.Id == variantId && x.IsActive && x.Product.IsActive, ct)
            ?? throw new KeyNotFoundException("Selected product variant was not found.");

        var p = v.Product;
        var img = p.Images.OrderByDescending(x => x.IsPrimary).ThenBy(x => x.DisplayOrder).FirstOrDefault()?.ImageUrl;
        var stock = v.Inventory?.StockQuantity ?? 0;
        var effective = v.DiscountedPrice ?? v.Price ?? 0m;

        return new CartItemDto(
            v.Id,
            p.Id,
            p.Name,
            p.Slug,
            v.Id,
            v.VariantName,
            v.PackagingType?.Name ?? "Other",
            v.PackSizeLabel,
            v.WeightOrVolume,
            v.NumberOfItems,
            v.Sku,
            img,
            v.Price,
            v.DiscountedPrice,
            effective,
            effective * quantity,
            quantity,
            stock
        );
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
