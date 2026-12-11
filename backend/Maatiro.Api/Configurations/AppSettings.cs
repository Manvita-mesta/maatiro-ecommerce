namespace Maatiro.Api.Configurations;

public class JwtSettings
{
    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = "MaatiroApi";
    public string Audience { get; set; } = "MaatiroStorefront";
    public int ExpiryMinutes { get; set; } = 1440;
}

public class RazorpaySettings
{
    public string KeyId { get; set; } = string.Empty;
    public string KeySecret { get; set; } = string.Empty;
    public string WebhookSecret { get; set; } = string.Empty;
}

public class WhatsAppSettings
{
    public string BusinessPhoneNumber { get; set; } = string.Empty;
    public string CloudApiToken { get; set; } = string.Empty;
    public string PhoneNumberId { get; set; } = string.Empty;
    public string ApiVersion { get; set; } = "v21.0";
}

public class EmailSettings
{
    public string SmtpHost { get; set; } = string.Empty;
    public int SmtpPort { get; set; } = 587;
    public string SmtpUser { get; set; } = string.Empty;
    public string SmtpPassword { get; set; } = string.Empty;
    public string FromEmail { get; set; } = string.Empty;
    public string FromName { get; set; } = "MAATIRO – Pure by Nature";
    public bool EnableSsl { get; set; } = true;
}
