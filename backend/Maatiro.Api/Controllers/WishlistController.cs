using Maatiro.Api.DTOs;
using Maatiro.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Maatiro.Api.Controllers;

[Route("api/wishlist")]
public class WishlistController : BaseApiController
{
    private readonly IWishlistService _wishlistService;

    public WishlistController(IWishlistService wishlistService)
    {
        _wishlistService = wishlistService;
    }

    [HttpGet]
    public async Task<ActionResult<List<WishlistItemDto>>> GetWishlist(CancellationToken ct)
    {
        return Ok(await _wishlistService.GetWishlistAsync(GetCurrentUserId(), GetSessionId(), ct));
    }

    [HttpPost("items")]
    public async Task<ActionResult<List<WishlistItemDto>>> AddItem([FromBody] AddToWishlistRequest req, CancellationToken ct)
    {
        return Ok(await _wishlistService.AddItemAsync(GetCurrentUserId(), GetSessionId(), req, ct));
    }

    [HttpDelete("items/{itemId:guid}")]
    public async Task<ActionResult<List<WishlistItemDto>>> RemoveItem(Guid itemId, CancellationToken ct)
    {
        return Ok(await _wishlistService.RemoveItemAsync(GetCurrentUserId(), GetSessionId(), itemId, ct));
    }

    [HttpPost("items/{itemId:guid}/move-to-cart")]
    public async Task<ActionResult<CartDto>> MoveToCart(Guid itemId, CancellationToken ct)
    {
        return Ok(await _wishlistService.MoveToCartAsync(GetCurrentUserId(), GetSessionId(), itemId, ct));
    }
}
