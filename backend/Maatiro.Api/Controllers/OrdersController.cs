using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Controllers;

[Route("api/orders")]
public class OrdersController : BaseApiController
{
    private readonly IOrderService _orderService;
    private readonly MaatiroDbContext _db;

    public OrdersController(IOrderService orderService, MaatiroDbContext db)
    {
        _orderService = orderService;
        _db = db;
    }

    [HttpPost("validate-coupon")]
    public async Task<ActionResult<CouponValidationResponse>> ValidateCoupon([FromBody] ValidateCouponRequest req, CancellationToken ct)
    {
        return Ok(await _orderService.ValidateCouponAsync(req.Code, req.Subtotal, ct));
    }

    [HttpPost("buy-now-preview")]
    public async Task<ActionResult<CheckoutPreviewResponse>> BuyNowPreview([FromBody] BuyNowPreviewRequest req, CancellationToken ct)
    {
        return Ok(await _orderService.GetBuyNowPreviewAsync(req, ct));
    }

    [HttpPost("checkout")]
    public async Task<ActionResult<OrderDto>> Checkout([FromBody] CheckoutRequest req, CancellationToken ct)
    {
        var order = await _orderService.CreateOrderFromCartAsync(GetCurrentUserId(), GetSessionId(), req, ct);
        return Ok(order);
    }

    [HttpPost("{orderId:guid}/razorpay-order")]
    public async Task<ActionResult<CreateRazorpayOrderResponse>> CreateRazorpayOrder(Guid orderId, CancellationToken ct)
    {
        return Ok(await _orderService.InitiatePaymentAsync(orderId, GetCurrentUserId(), ct));
    }

    [HttpPost("verify-payment")]
    public async Task<ActionResult<OrderDto>> VerifyPayment([FromBody] VerifyRazorpayPaymentRequest req, CancellationToken ct)
    {
        return Ok(await _orderService.VerifyPaymentAsync(req, GetCurrentUserId(), GetSessionId(), ct));
    }

    [HttpPost("payment-failed")]
    public async Task<ActionResult<OrderDto>> RecordFailure([FromBody] RecordPaymentFailureRequest req, CancellationToken ct)
    {
        return Ok(await _orderService.RecordPaymentFailureAsync(req, GetCurrentUserId(), ct));
    }

    [HttpPost("razorpay-webhook")]
    public async Task<IActionResult> RazorpayWebhook(CancellationToken ct)
    {
        using var reader = new StreamReader(Request.Body);
        var rawPayload = await reader.ReadToEndAsync(ct);
        var signature = Request.Headers["X-Razorpay-Signature"].FirstOrDefault() ?? string.Empty;

        await _orderService.HandleRazorpayWebhookAsync(rawPayload, signature, ct);
        return Ok(new { status = "ok" });
    }

    [Authorize]
    [HttpGet("my-orders")]
    public async Task<ActionResult<List<OrderDto>>> GetMyOrders(CancellationToken ct)
    {
        var userId = GetCurrentUserId()!.Value;
        var orders = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);

        return Ok(orders.Select(o => o.ToDto()).ToList());
    }

    [HttpGet("track/{orderNumber}")]
    public async Task<ActionResult<OrderDto>> TrackByOrderNumber(string orderNumber, [FromQuery] string? email, CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.OrderNumber == orderNumber.Trim().ToUpper(), ct);

        if (order == null) return NotFound(new { error = "Order not found." });

        var isAdmin = User.IsInRole("Admin");
        var ownerMatches = userId.HasValue && order.UserId == userId.Value;
        var emailMatches = !string.IsNullOrWhiteSpace(email) && string.Equals(order.CustomerEmail, email.Trim(), StringComparison.OrdinalIgnoreCase);

        if (!isAdmin && !ownerMatches && !emailMatches)
            return Unauthorized(new { error = "Please sign in or provide the matching order email to view order details." });

        return Ok(order.ToDto());
    }

    [Authorize]
    [HttpGet("{orderId:guid}")]
    public async Task<ActionResult<OrderDto>> GetOrderById(Guid orderId, CancellationToken ct)
    {
        var userId = GetCurrentUserId()!.Value;
        var isAdmin = User.IsInRole("Admin");

        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct);

        if (order == null) return NotFound();
        if (!isAdmin && order.UserId != userId) return Forbid();

        return Ok(order.ToDto());
    }
}
