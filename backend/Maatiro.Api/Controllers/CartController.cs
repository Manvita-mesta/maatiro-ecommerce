using Maatiro.Api.DTOs;
using Maatiro.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Maatiro.Api.Controllers;

[Route("api/cart")]
public class CartController : BaseApiController
{
    private readonly ICartService _cartService;

    public CartController(ICartService cartService)
    {
        _cartService = cartService;
    }

    [HttpGet]
    public async Task<ActionResult<CartDto>> GetCart(CancellationToken ct)
    {
        return Ok(await _cartService.GetCartAsync(GetCurrentUserId(), GetSessionId(), ct));
    }

    [HttpPost("items")]
    public async Task<ActionResult<CartDto>> AddItem([FromBody] AddToCartRequest req, CancellationToken ct)
    {
        return Ok(await _cartService.AddItemAsync(GetCurrentUserId(), GetSessionId(), req, ct));
    }

    [HttpPut("items/{itemId:guid}")]
    public async Task<ActionResult<CartDto>> UpdateItem(Guid itemId, [FromBody] UpdateCartItemRequest req, CancellationToken ct)
    {
        return Ok(await _cartService.UpdateItemAsync(GetCurrentUserId(), GetSessionId(), itemId, req, ct));
    }

    [HttpDelete("items/{itemId:guid}")]
    public async Task<ActionResult<CartDto>> RemoveItem(Guid itemId, CancellationToken ct)
    {
        return Ok(await _cartService.RemoveItemAsync(GetCurrentUserId(), GetSessionId(), itemId, ct));
    }

    [HttpDelete]
    public async Task<IActionResult> ClearCart(CancellationToken ct)
    {
        await _cartService.ClearCartAsync(GetCurrentUserId(), GetSessionId(), ct);
        return NoContent();
    }
}
