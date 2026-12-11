using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace Maatiro.Api.Controllers;

[ApiController]
public abstract class BaseApiController : ControllerBase
{
    protected Guid? GetCurrentUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(raw, out var id) ? id : null;
    }

    protected string? GetSessionId()
    {
        return Request.Headers["X-Session-Id"].FirstOrDefault();
    }
}
