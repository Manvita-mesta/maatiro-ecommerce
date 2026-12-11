using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Maatiro.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Controllers;

[Route("api/wishlist")]
public class WishlistController : BaseApiController
{
    private readonly MaatiroDbContext _db;
    private readonly ICartService _cartService;

    public WishlistController(MaatiroDbContext db, ICartService cartService)
    {
        _db = db;
        _cartService = cartService;
    }

    [HttpGet]
    public async Task<ActionResult<List<WishlistItemDto>>> GetWishlist(CancellationToken ct)
    {
        var wishlist = await FindWishlistAsync(createIfMissing: false, ct);
        if (wishlist == null) return Ok(new List<WishlistItemDto>());
        return Ok(MapItems(wishlist));
    }

    [HttpPost("items")]
    public async Task<ActionResult<List<WishlistItemDto>>> AddItem([FromBody] AddToWishlistRequest req, CancellationToken ct)
    {
        var productExists = await _db.Products.AnyAsync(p => p.Id == req.ProductId && p.IsActive, ct);
        if (!productExists) return NotFound(new { error = "Product not found." });

        var wishlist = await FindWishlistAsync(createIfMissing: true, ct);
        if (wishlist == null) return BadRequest(new { error = "Missing user or session identifier." });

        var exists = wishlist.Items.Any(i => i.ProductId == req.ProductId && i.ProductVariantId == req.ProductVariantId);
        if (!exists)
        {
            wishlist.Items.Add(new WishlistItem
            {
                ProductId = req.ProductId,
                ProductVariantId = req.ProductVariantId
            });
            await _db.SaveChangesAsync(ct);
            wishlist = await FindWishlistAsync(createIfMissing: false, ct);
        }

        return Ok(MapItems(wishlist!));
    }

    [HttpDelete("items/{itemId:guid}")]
    public async Task<ActionResult<List<WishlistItemDto>>> RemoveItem(Guid itemId, CancellationToken ct)
    {
        var wishlist = await FindWishlistAsync(createIfMissing: false, ct);
        if (wishlist != null)
        {
            var item = wishlist.Items.FirstOrDefault(i => i.Id == itemId);
            if (item != null)
            {
                _db.WishlistItems.Remove(item);
                await _db.SaveChangesAsync(ct);
                wishlist = await FindWishlistAsync(createIfMissing: false, ct);
            }
        }
        return Ok(wishlist != null ? MapItems(wishlist) : new List<WishlistItemDto>());
    }

    [HttpPost("items/{itemId:guid}/move-to-cart")]
    public async Task<ActionResult<CartDto>> MoveToCart(Guid itemId, CancellationToken ct)
    {
        var wishlist = await FindWishlistAsync(createIfMissing: false, ct);
        var item = wishlist?.Items.FirstOrDefault(i => i.Id == itemId);
        if (item == null) return NotFound(new { error = "Wishlist item not found." });

        var variantId = item.ProductVariantId
            ?? item.Product.Variants.OrderByDescending(v => v.IsDefault).FirstOrDefault(v => v.IsActive)?.Id;

        if (!variantId.HasValue)
            return BadRequest(new { error = "No active variant available for this product." });

        var cart = await _cartService.AddItemAsync(GetCurrentUserId(), GetSessionId(), new AddToCartRequest(variantId.Value, 1), ct);
        _db.WishlistItems.Remove(item);
        await _db.SaveChangesAsync(ct);

        return Ok(cart);
    }

    private async Task<Wishlist?> FindWishlistAsync(bool createIfMissing, CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var sessionId = GetSessionId();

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
