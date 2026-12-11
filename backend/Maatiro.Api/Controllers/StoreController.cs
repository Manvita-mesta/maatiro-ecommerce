using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Controllers;

[Route("api/store")]
public class StoreController : BaseApiController
{
    private readonly MaatiroDbContext _db;

    public StoreController(MaatiroDbContext db)
    {
        _db = db;
    }

    [HttpGet("settings")]
    public async Task<ActionResult<StoreSettings>> GetStoreSettings(CancellationToken ct)
    {
        var settings = await _db.StoreSettings.AsNoTracking().FirstOrDefaultAsync(ct);
        return Ok(settings ?? new StoreSettings());
    }

    [HttpGet("shipping")]
    public async Task<ActionResult<ShippingSettings>> GetShippingSettings(CancellationToken ct)
    {
        var settings = await _db.ShippingSettings.AsNoTracking().FirstOrDefaultAsync(ct);
        return Ok(settings ?? new ShippingSettings());
    }

    [HttpPost("newsletter")]
    public async Task<IActionResult> SubscribeNewsletter([FromBody] NewsletterSubscribeRequest req, CancellationToken ct)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        var existing = await _db.NewsletterSubscribers.FirstOrDefaultAsync(s => s.Email == email, ct);
        if (existing != null)
        {
            existing.IsActive = true;
            await _db.SaveChangesAsync(ct);
            return Ok(new { message = "You are subscribed to MAATIRO updates." });
        }

        _db.NewsletterSubscribers.Add(new NewsletterSubscriber { Email = email, IsActive = true });
        await _db.SaveChangesAsync(ct);
        return Ok(new { message = "Thank you for subscribing to MAATIRO." });
    }

    [HttpPost("contact")]
    public async Task<IActionResult> SubmitContact([FromBody] ContactMessageRequest req, CancellationToken ct)
    {
        _db.ContactMessages.Add(new ContactMessage
        {
            Name = req.Name.Trim(),
            Email = req.Email.Trim(),
            Phone = req.Phone?.Trim(),
            Subject = req.Subject.Trim(),
            Message = req.Message.Trim()
        });
        await _db.SaveChangesAsync(ct);
        return Ok(new { message = "Your message has been received. Our team will respond shortly." });
    }
}
