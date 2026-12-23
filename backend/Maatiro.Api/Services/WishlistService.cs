using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Services;

public interface IWishlistService
{
    Task<List<WishlistItemDto>> GetWishlistAsync(Guid? userId, string? sessionId, CancellationToken ct = default);
    Task<List<WishlistItemDto>> AddItemAsync(Guid? userId, string? sessionId, AddToWishlistRequest req, CancellationToken ct = default);
    Task<List<WishlistItemDto>> RemoveItemAsync(Guid? userId, string? sessionId, Guid itemId, CancellationToken ct = default);
    Task<CartDto> MoveToCartAsync(Guid? userId, string? sessionId, Guid itemId, CancellationToken ct = default);
    Task MergeGuestWishlistAsync(Guid userId, string? sessionId, CancellationToken ct = default);
}

public class WishlistService : IWishlistService
{
    private readonly MaatiroDbContext _db;
    private readonly ICartService _cartService;

    public WishlistService(MaatiroDbContext db, ICartService cartService)
    {
        _db = db;
        _cartService = cartService;
    }

    public async Task<List<WishlistItemDto>> GetWishlistAsync(Guid? userId, string? sessionId, CancellationToken ct = default)
    {
        var wishlist = await FindWishlistAsync(userId, sessionId, createIfMissing: false, ct);
        return wishlist == null ? new List<WishlistItemDto>() : MapItems(wishlist);
    }

    public async Task<List<WishlistItemDto>> AddItemAsync(Guid? userId, string? sessionId, AddToWishlistRequest req, CancellationToken ct = default)
    {
        var productExists = await _db.Products.AnyAsync(p => p.Id == req.ProductId && p.IsActive, ct);
        if (!productExists) throw new KeyNotFoundException("Product not found.");

        var wishlist = await FindWishlistAsync(userId, sessionId, createIfMissing: true, ct)
            ?? throw new InvalidOperationException("Missing user or session identifier.");

        var exists = wishlist.Items.Any(i => i.ProductId == req.ProductId && i.ProductVariantId == req.ProductVariantId);
        if (!exists)
        {
            _db.WishlistItems.Add(new WishlistItem
            {
                WishlistId = wishlist.Id,
                ProductId = req.ProductId,
                ProductVariantId = req.ProductVariantId
            });
            await _db.SaveChangesAsync(ct);
            wishlist = await FindWishlistAsync(userId, sessionId, createIfMissing: false, ct);
        }

        return wishlist == null ? new List<WishlistItemDto>() : MapItems(wishlist);
    }

    public async Task<List<WishlistItemDto>> RemoveItemAsync(Guid? userId, string? sessionId, Guid itemId, CancellationToken ct = default)
    {
        var wishlist = await FindWishlistAsync(userId, sessionId, createIfMissing: false, ct);
        if (wishlist != null)
        {
            var item = wishlist.Items.FirstOrDefault(i => i.Id == itemId);
            if (item != null)
            {
                _db.WishlistItems.Remove(item);
                await _db.SaveChangesAsync(ct);
                wishlist = await FindWishlistAsync(userId, sessionId, createIfMissing: false, ct);
            }
        }

        return wishlist == null ? new List<WishlistItemDto>() : MapItems(wishlist);
    }

    public async Task<CartDto> MoveToCartAsync(Guid? userId, string? sessionId, Guid itemId, CancellationToken ct = default)
    {
        var wishlist = await FindWishlistAsync(userId, sessionId, createIfMissing: false, ct);
        var item = wishlist?.Items.FirstOrDefault(i => i.Id == itemId)
            ?? throw new KeyNotFoundException("Wishlist item not found.");

        var variantId = item.ProductVariantId
            ?? item.Product.Variants.OrderByDescending(v => v.IsDefault).FirstOrDefault(v => v.IsActive)?.Id
            ?? throw new InvalidOperationException("No active variant available for this product.");

        var cart = await _cartService.AddItemAsync(userId, sessionId, new AddToCartRequest(variantId, 1), ct);
        _db.WishlistItems.Remove(item);
        await _db.SaveChangesAsync(ct);

        return cart;
    }

    public async Task MergeGuestWishlistAsync(Guid userId, string? sessionId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(sessionId)) return;

        var guestWishlist = await _db.Wishlists
            .Include(w => w.Items)
            .FirstOrDefaultAsync(w => w.SessionId == sessionId && w.UserId == null, ct);

        if (guestWishlist == null) return;

        var userWishlist = await FindWishlistAsync(userId, null, createIfMissing: true, ct);
        if (userWishlist == null) return;

        foreach (var gItem in guestWishlist.Items)
        {
            var exists = userWishlist.Items.Any(i =>
                i.ProductId == gItem.ProductId && i.ProductVariantId == gItem.ProductVariantId);
            if (!exists)
            {
                _db.WishlistItems.Add(new WishlistItem
                {
                    WishlistId = userWishlist.Id,
                    ProductId = gItem.ProductId,
                    ProductVariantId = gItem.ProductVariantId
                });
            }
        }

        _db.Wishlists.Remove(guestWishlist);
        await _db.SaveChangesAsync(ct);
    }

    private async Task<Wishlist?> FindWishlistAsync(Guid? userId, string? sessionId, bool createIfMissing, CancellationToken ct)
    {
        IQueryable<Wishlist> query = _db.Wishlists
            .Include(w => w.Items).ThenInclude(i => i.Product).ThenInclude(p => p.Images)
            .Include(w => w.Items).ThenInclude(i => i.Product).ThenInclude(p => p.Variants).ThenInclude(v => v.Inventory)
            .Include(w => w.Items).ThenInclude(i => i.Product).ThenInclude(p => p.Variants).ThenInclude(v => v.PackagingType)
            .Include(w => w.Items).ThenInclude(i => i.ProductVariant).ThenInclude(v => v!.Inventory)
            .Include(w => w.Items).ThenInclude(i => i.ProductVariant).ThenInclude(v => v!.PackagingType);

        Wishlist? wishlist = null;
        if (userId.HasValue)
            wishlist = await query.FirstOrDefaultAsync(w => w.UserId == userId.Value, ct);
        else if (!string.IsNullOrWhiteSpace(sessionId))
            wishlist = await query.FirstOrDefaultAsync(w => w.SessionId == sessionId && w.UserId == null, ct);

        if (wishlist == null && createIfMissing && (userId.HasValue || !string.IsNullOrWhiteSpace(sessionId)))
        {
            wishlist = new Wishlist { UserId = userId, SessionId = userId.HasValue ? null : sessionId };
            _db.Wishlists.Add(wishlist);
            await _db.SaveChangesAsync(ct);
        }

        return wishlist;
    }

    private static List<WishlistItemDto> MapItems(Wishlist wishlist)
    {
        return wishlist.Items.OrderByDescending(i => i.CreatedAt).Select(i =>
        {
            var variant = i.ProductVariant ?? i.Product.Variants.OrderByDescending(v => v.IsDefault).FirstOrDefault(v => v.IsActive);
            var img = i.Product.Images.OrderByDescending(x => x.IsPrimary).ThenBy(x => x.DisplayOrder).FirstOrDefault()?.ImageUrl;
            var inStock = (variant?.Inventory?.StockQuantity ?? 0) > 0;
            return new WishlistItemDto(
                i.Id,
                i.ProductId,
                i.Product.Name,
                i.Product.Slug,
                img,
                variant?.Id,
                variant?.VariantName,
                variant?.PackagingType?.Name,
                variant?.Price,
                variant?.DiscountedPrice,
                inStock,
                i.CreatedAt
            );
        }).ToList();
    }
}
