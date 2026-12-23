using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Maatiro.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Controllers;

[Route("api/auth")]
public class AuthController : BaseApiController
{
    private readonly UserManager<AppUser> _userManager;
    private readonly IJwtTokenService _jwt;
    private readonly ICartService _cartService;
    private readonly IWishlistService _wishlistService;
    private readonly IEmailService _emailService;
    private readonly MaatiroDbContext _db;

    public AuthController(
        UserManager<AppUser> userManager,
        IJwtTokenService jwt,
        ICartService cartService,
        IWishlistService wishlistService,
        IEmailService emailService,
        MaatiroDbContext db)
    {
        _userManager = userManager;
        _jwt = jwt;
        _cartService = cartService;
        _wishlistService = wishlistService;
        _emailService = emailService;
        _db = db;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest req, CancellationToken ct)
    {
        if (req.Password != req.ConfirmPassword)
            return BadRequest(new { error = "Passwords do not match." });

        var existing = await _userManager.FindByEmailAsync(req.Email);
        if (existing != null)
            return Conflict(new { error = "An account with this email already exists." });

        var user = new AppUser
        {
            UserName = req.Email.Trim().ToLowerInvariant(),
            Email = req.Email.Trim().ToLowerInvariant(),
            FullName = req.FullName.Trim(),
            PhoneNumber = req.PhoneNumber.Trim(),
            IsActive = true
        };

        var result = await _userManager.CreateAsync(user, req.Password);
        if (!result.Succeeded)
            return BadRequest(new { error = string.Join(" ", result.Errors.Select(e => e.Description)) });

        await _userManager.AddToRoleAsync(user, "Customer");

        var sessionId = GetSessionId();
        await _cartService.MergeGuestCartAsync(user.Id, sessionId, ct);
        await _wishlistService.MergeGuestWishlistAsync(user.Id, sessionId, ct);

        var roles = await _userManager.GetRolesAsync(user);
        var (token, expiresAt) = _jwt.GenerateToken(user, roles);

        return Ok(new AuthResponse(token, expiresAt, new UserProfileDto(user.Id, user.FullName, user.Email!, user.PhoneNumber, roles, user.CreatedAt)));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest req, CancellationToken ct)
    {
        var user = await _userManager.FindByEmailAsync(req.Email.Trim().ToLowerInvariant());
        if (user == null || !user.IsActive)
            return Unauthorized(new { error = "Invalid email or password." });

        var valid = await _userManager.CheckPasswordAsync(user, req.Password);
        if (!valid)
            return Unauthorized(new { error = "Invalid email or password." });

        var sessionId = GetSessionId();
        await _cartService.MergeGuestCartAsync(user.Id, sessionId, ct);
        await _wishlistService.MergeGuestWishlistAsync(user.Id, sessionId, ct);

        var roles = await _userManager.GetRolesAsync(user);
        var (token, expiresAt) = _jwt.GenerateToken(user, roles);

        return Ok(new AuthResponse(token, expiresAt, new UserProfileDto(user.Id, user.FullName, user.Email!, user.PhoneNumber, roles, user.CreatedAt)));
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest req, [FromServices] IConfiguration config, CancellationToken ct)
    {
        var user = await _userManager.FindByEmailAsync(req.Email.Trim().ToLowerInvariant());
        if (user != null)
        {
            var token = await _userManager.GeneratePasswordResetTokenAsync(user);
            var frontendUrl = config["FrontendUrl"] ?? "http://localhost:3000";
            var resetLink = $"{frontendUrl}/reset-password?email={Uri.EscapeDataString(user.Email!)}&token={Uri.EscapeDataString(token)}";
            await _emailService.SendPasswordResetAsync(user.Email!, resetLink, ct);
        }

        return Ok(new { message = "If an account exists for that email, a password reset instruction has been issued." });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest req)
    {
        if (req.NewPassword != req.ConfirmPassword)
            return BadRequest(new { error = "Passwords do not match." });

        var user = await _userManager.FindByEmailAsync(req.Email.Trim().ToLowerInvariant());
        if (user == null)
            return BadRequest(new { error = "Invalid reset request." });

        var res = await _userManager.ResetPasswordAsync(user, req.Token, req.NewPassword);
        if (!res.Succeeded)
            return BadRequest(new { error = string.Join(" ", res.Errors.Select(e => e.Description)) });

        return Ok(new { message = "Password updated successfully." });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserProfileDto>> GetProfile()
    {
        var userId = GetCurrentUserId();
        var user = await _userManager.FindByIdAsync(userId.ToString()!);
        if (user == null) return Unauthorized();

        var roles = await _userManager.GetRolesAsync(user);
        return Ok(new UserProfileDto(user.Id, user.FullName, user.Email!, user.PhoneNumber, roles, user.CreatedAt));
    }

    [Authorize]
    [HttpPut("me")]
    public async Task<ActionResult<UserProfileDto>> UpdateProfile([FromBody] UpdateProfileRequest req)
    {
        var userId = GetCurrentUserId();
        var user = await _userManager.FindByIdAsync(userId.ToString()!);
        if (user == null) return Unauthorized();

        user.FullName = req.FullName.Trim();
        user.PhoneNumber = req.PhoneNumber.Trim();
        user.UpdatedAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);

        var roles = await _userManager.GetRolesAsync(user);
        return Ok(new UserProfileDto(user.Id, user.FullName, user.Email!, user.PhoneNumber, roles, user.CreatedAt));
    }

    [Authorize]
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest req)
    {
        if (req.NewPassword != req.ConfirmPassword)
            return BadRequest(new { error = "New passwords do not match." });

        var userId = GetCurrentUserId();
        var user = await _userManager.FindByIdAsync(userId.ToString()!);
        if (user == null) return Unauthorized();

        var result = await _userManager.ChangePasswordAsync(user, req.CurrentPassword, req.NewPassword);
        if (!result.Succeeded)
            return BadRequest(new { error = string.Join(" ", result.Errors.Select(e => e.Description)) });

        return Ok(new { message = "Password changed successfully." });
    }

    [Authorize]
    [HttpGet("addresses")]
    public async Task<ActionResult<List<AddressDto>>> GetAddresses(CancellationToken ct)
    {
        var userId = GetCurrentUserId()!.Value;
        var list = await _db.Addresses
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.IsDefault)
            .ThenByDescending(a => a.CreatedAt)
            .Select(a => new AddressDto(a.Id, a.FullName, a.Phone, a.HouseFlatNumber, a.Street, a.Area, a.City, a.State, a.PinCode, a.Landmark, a.IsDefault))
            .ToListAsync(ct);
        return Ok(list);
    }

    [Authorize]
    [HttpPost("addresses")]
    public async Task<ActionResult<AddressDto>> AddAddress([FromBody] UpsertAddressRequest req, CancellationToken ct)
    {
        var userId = GetCurrentUserId()!.Value;
        if (req.IsDefault)
        {
            var existingDefaults = await _db.Addresses.Where(a => a.UserId == userId && a.IsDefault).ToListAsync(ct);
            foreach (var d in existingDefaults) d.IsDefault = false;
        }

        var addr = new Address
        {
            UserId = userId,
            FullName = req.FullName.Trim(),
            Phone = req.Phone.Trim(),
            HouseFlatNumber = req.HouseFlatNumber.Trim(),
            Street = req.Street.Trim(),
            Area = req.Area.Trim(),
            City = req.City.Trim(),
            State = req.State.Trim(),
            PinCode = req.PinCode.Trim(),
            Landmark = req.Landmark?.Trim(),
            IsDefault = req.IsDefault
        };
        _db.Addresses.Add(addr);
        await _db.SaveChangesAsync(ct);

        return Ok(new AddressDto(addr.Id, addr.FullName, addr.Phone, addr.HouseFlatNumber, addr.Street, addr.Area, addr.City, addr.State, addr.PinCode, addr.Landmark, addr.IsDefault));
    }

    [Authorize]
    [HttpDelete("addresses/{id:guid}")]
    public async Task<IActionResult> DeleteAddress(Guid id, CancellationToken ct)
    {
        var userId = GetCurrentUserId()!.Value;
        var addr = await _db.Addresses.FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId, ct);
        if (addr == null) return NotFound();

        _db.Addresses.Remove(addr);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
