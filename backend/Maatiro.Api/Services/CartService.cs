using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Services;

public interface ICartService
{
    Task<CartDto> GetCartAsync(Guid? userId, string? sessionId, CancellationToken ct = default);
    Task<CartDto> AddItemAsync(Guid? userId, string? sessionId, AddToCartRequest req, CancellationToken ct = default);
    Task<CartDto> UpdateItemAsync(Guid? userId, string? sessionId, Guid itemId, UpdateCartItemRequest req, CancellationToken ct = default);
    Task<CartDto> RemoveItemAsync(Guid? userId, string? sessionId, Guid itemId, CancellationToken ct = default);
    Task ClearCartAsync(Guid? userId, string? sessionId, CancellationToken ct = default);
    Task MergeGuestCartAsync(Guid userId, string? sessionId, CancellationToken ct = default);
}

public class CartService : ICartService
{
    private readonly MaatiroDbContext _db;

    public CartService(MaatiroDbContext db)
    {
        _db = db;
    }

    public async Task<CartDto> GetCartAsync(Guid? userId, string? sessionId, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, sessionId, createIfMissing: false, ct);
        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task<CartDto> AddItemAsync(Guid? userId, string? sessionId, AddToCartRequest req, CancellationToken ct = default)
    {
        if (req.Quantity < 1 || req.Quantity > 99)
            throw new InvalidOperationException("Quantity must be between 1 and 99.");

        var variant = await _db.ProductVariants
            .Include(v => v.Inventory)
            .Include(v => v.Product)
            .FirstOrDefaultAsync(v => v.Id == req.ProductVariantId && v.IsActive && v.Product.IsActive, ct)
            ?? throw new KeyNotFoundException("Selected product variant was not found.");

        if (!variant.Price.HasValue || variant.Price.Value <= 0)
            throw new InvalidOperationException("This product variant does not have a configured price yet.");

        var available = variant.Inventory?.StockQuantity ?? 0;
        if (available <= 0)
            throw new InvalidOperationException("This product variant is currently out of stock.");

        var cart = await FindOrCreateCartAsync(userId, sessionId, createIfMissing: true, ct)
            ?? throw new InvalidOperationException("Unable to resolve cart.");

        var existing = cart.Items.FirstOrDefault(i => i.ProductVariantId == req.ProductVariantId);
        var desiredQty = (existing?.Quantity ?? 0) + req.Quantity;
        if (desiredQty > available)
            throw new InvalidOperationException($"Only {available} units are available in stock.");

        if (existing != null)
        {
            existing.Quantity = desiredQty;
            existing.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            cart.Items.Add(new CartItem
            {
                ProductVariantId = req.ProductVariantId,
                Quantity = req.Quantity
            });
        }

        cart.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        cart = await FindOrCreateCartAsync(userId, sessionId, createIfMissing: false, ct);
        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task<CartDto> UpdateItemAsync(Guid? userId, string? sessionId, Guid itemId, UpdateCartItemRequest req, CancellationToken ct = default)
    {
        if (req.Quantity < 1 || req.Quantity > 99)
            throw new InvalidOperationException("Quantity must be between 1 and 99.");

        var cart = await FindOrCreateCartAsync(userId, sessionId, createIfMissing: false, ct)
            ?? throw new KeyNotFoundException("Cart not found.");

        var item = cart.Items.FirstOrDefault(i => i.Id == itemId)
            ?? throw new KeyNotFoundException("Cart item not found.");

        var targetVariantId = req.NewProductVariantId ?? item.ProductVariantId;
        var variant = await _db.ProductVariants
            .Include(v => v.Inventory)
            .FirstOrDefaultAsync(v => v.Id == targetVariantId && v.IsActive, ct)
            ?? throw new KeyNotFoundException("Product variant not found.");

        if (!variant.Price.HasValue || variant.Price.Value <= 0)
            throw new InvalidOperationException("This product variant does not have a configured price yet.");

        var available = variant.Inventory?.StockQuantity ?? 0;
        if (req.Quantity > available)
            throw new InvalidOperationException($"Only {available} units are available in stock.");

        if (req.NewProductVariantId.HasValue && req.NewProductVariantId.Value != item.ProductVariantId)
        {
            var duplicate = cart.Items.FirstOrDefault(i => i.ProductVariantId == targetVariantId && i.Id != itemId);
            if (duplicate != null)
            {
                var mergedQty = duplicate.Quantity + req.Quantity;
                if (mergedQty > available)
                    throw new InvalidOperationException($"Only {available} units are available in stock.");
                duplicate.Quantity = mergedQty;
                duplicate.UpdatedAt = DateTime.UtcNow;
                _db.CartItems.Remove(item);
            }
            else
            {
                item.ProductVariantId = targetVariantId;
                item.Quantity = req.Quantity;
                item.UpdatedAt = DateTime.UtcNow;
            }
        }
        else
        {
            item.Quantity = req.Quantity;
            item.UpdatedAt = DateTime.UtcNow;
        }

        cart.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        cart = await FindOrCreateCartAsync(userId, sessionId, createIfMissing: false, ct);
        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task<CartDto> RemoveItemAsync(Guid? userId, string? sessionId, Guid itemId, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, sessionId, createIfMissing: false, ct);
        if (cart != null)
        {
            var item = cart.Items.FirstOrDefault(i => i.Id == itemId);
            if (item != null)
            {
                _db.CartItems.Remove(item);
                cart.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
            }
        }
        cart = await FindOrCreateCartAsync(userId, sessionId, createIfMissing: false, ct);
        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task ClearCartAsync(Guid? userId, string? sessionId, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, sessionId, createIfMissing: false, ct);
        if (cart != null && cart.Items.Any())
        {
            _db.CartItems.RemoveRange(cart.Items);
            await _db.SaveChangesAsync(ct);
        }
    }

    public async Task MergeGuestCartAsync(Guid userId, string? sessionId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(sessionId)) return;

        var guestCart = await _db.Carts
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Inventory)
            .FirstOrDefaultAsync(c => c.SessionId == sessionId && c.UserId == null, ct);

        if (guestCart == null) return;

        var userCart = await FindOrCreateCartAsync(userId, null, createIfMissing: true, ct)!;
        foreach (var gItem in guestCart.Items)
        {
            var stock = gItem.ProductVariant.Inventory?.StockQuantity ?? 0;
            if (stock <= 0) continue;

            var existing = userCart!.Items.FirstOrDefault(i => i.ProductVariantId == gItem.ProductVariantId);
            if (existing != null)
            {
                existing.Quantity = Math.Min(existing.Quantity + gItem.Quantity, stock);
                existing.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                userCart.Items.Add(new CartItem
                {
                    ProductVariantId = gItem.ProductVariantId,
                    Quantity = Math.Min(gItem.Quantity, stock)
                });
            }
        }

        _db.Carts.Remove(guestCart);
        await _db.SaveChangesAsync(ct);
    }

    private async Task<Cart?> FindOrCreateCartAsync(Guid? userId, string? sessionId, bool createIfMissing, CancellationToken ct)
    {
        IQueryable<Cart> query = _db.Carts
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                        .ThenInclude(p => p.Images)
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.PackagingType)
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Inventory);

        Cart? cart = null;
        if (userId.HasValue)
        {
            cart = await query.FirstOrDefaultAsync(c => c.UserId == userId.Value, ct);
        }
        else if (!string.IsNullOrWhiteSpace(sessionId))
        {
            cart = await query.FirstOrDefaultAsync(c => c.SessionId == sessionId && c.UserId == null, ct);
        }

        if (cart == null && createIfMissing && (userId.HasValue || !string.IsNullOrWhiteSpace(sessionId)))
        {
            cart = new Cart
            {
                UserId = userId,
                SessionId = userId.HasValue ? null : sessionId
            };
            _db.Carts.Add(cart);
            await _db.SaveChangesAsync(ct);
        }

        return cart;
    }

    private async Task<CartDto> BuildCartDtoAsync(Cart? cart, CancellationToken ct)
    {
        if (cart == null || cart.Items.Count == 0)
        {
            return new CartDto(cart?.Id ?? Guid.Empty, new List<CartItemDto>(), 0, 0m, 0m, 0m, false, false);
        }

        var shipping = await _db.ShippingSettings.FirstOrDefaultAsync(ct);
        var items = new List<CartItemDto>();
        decimal subtotal = 0m;
        bool hasUnpriced = false;
        bool hasStockIssues = false;

        foreach (var ci in cart.Items.OrderBy(i => i.CreatedAt))
        {
            var v = ci.ProductVariant;
            var p = v.Product;
            var img = p.Images.OrderByDescending(x => x.IsPrimary).ThenBy(x => x.DisplayOrder).FirstOrDefault()?.ImageUrl;
            var stock = v.Inventory?.StockQuantity ?? 0;
            var effective = v.DiscountedPrice ?? v.Price ?? 0m;
            if (!v.Price.HasValue || v.Price.Value <= 0) hasUnpriced = true;
            if (stock < ci.Quantity) hasStockIssues = true;

            var lineTotal = effective * ci.Quantity;
            subtotal += lineTotal;

            items.Add(new CartItemDto(
                ci.Id,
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
                lineTotal,
                ci.Quantity,
                stock
            ));
        }

        decimal shippingCharge = 0m;
        if (shipping != null && subtotal > 0)
        {
            if (shipping.IsFreeShippingEnabled && subtotal >= shipping.FreeShippingThreshold)
                shippingCharge = 0m;
            else
                shippingCharge = shipping.FlatRate;
        }

        return new CartDto(
            cart.Id,
            items,
            items.Sum(i => i.Quantity),
            subtotal,
            shippingCharge,
            subtotal + shippingCharge,
            hasUnpriced,
            hasStockIssues
        );
    }
}
