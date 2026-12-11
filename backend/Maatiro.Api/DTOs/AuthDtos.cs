using System.ComponentModel.DataAnnotations;

namespace Maatiro.Api.DTOs;

public record RegisterRequest(
    [Required, MaxLength(120)] string FullName,
    [Required, EmailAddress] string Email,
    [Required, MinLength(8), MaxLength(20)] string PhoneNumber,
    [Required, MinLength(8)] string Password,
    [Required] string ConfirmPassword
);

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

public record ForgotPasswordRequest([Required, EmailAddress] string Email);

public record ResetPasswordRequest(
    [Required, EmailAddress] string Email,
    [Required] string Token,
    [Required, MinLength(8)] string NewPassword,
    [Required] string ConfirmPassword
);

public record ChangePasswordRequest(
    [Required] string CurrentPassword,
    [Required, MinLength(8)] string NewPassword,
    [Required] string ConfirmPassword
);

public record UpdateProfileRequest(
    [Required, MaxLength(120)] string FullName,
    [Required, MaxLength(20)] string PhoneNumber
);

public record AuthResponse(
    string Token,
    DateTime ExpiresAt,
    UserProfileDto User
);

public record UserProfileDto(
    Guid Id,
    string FullName,
    string Email,
    string? PhoneNumber,
    IList<string> Roles,
    DateTime CreatedAt
);

public record AddressDto(
    Guid Id,
    string FullName,
    string Phone,
    string HouseFlatNumber,
    string Street,
    string Area,
    string City,
    string State,
    string PinCode,
    string? Landmark,
    bool IsDefault
);

public record UpsertAddressRequest(
    [Required] string FullName,
    [Required] string Phone,
    [Required] string HouseFlatNumber,
    [Required] string Street,
    [Required] string Area,
    [Required] string City,
    [Required] string State,
    [Required] string PinCode,
    string? Landmark,
    bool IsDefault
);
