using System.Net;
using System.Net.Mail;
using Maatiro.Api.Configurations;
using Maatiro.Api.Entities;
using Microsoft.Extensions.Options;

namespace Maatiro.Api.Services;

public interface IEmailService
{
    bool IsConfigured { get; }
    Task SendOrderConfirmationAsync(Order order, CancellationToken ct = default);
    Task SendPasswordResetAsync(string toEmail, string resetLink, CancellationToken ct = default);
}

public class EmailService : IEmailService
{
    private readonly EmailSettings _settings;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IOptions<EmailSettings> settings, ILogger<EmailService> logger)
    {
        _settings = settings.Value;
        _logger = logger;
    }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_settings.SmtpHost) &&
        !string.IsNullOrWhiteSpace(_settings.SmtpUser) &&
        !string.IsNullOrWhiteSpace(_settings.SmtpPassword) &&
        !string.IsNullOrWhiteSpace(_settings.FromEmail);

    public async Task SendOrderConfirmationAsync(Order order, CancellationToken ct = default)
    {
        var subject = $"MAATIRO Order Confirmation – {order.OrderNumber}";
        var itemsHtml = string.Join("", order.Items.Select(i =>
            $"<li>{WebUtility.HtmlEncode(i.ProductName)} ({WebUtility.HtmlEncode(i.VariantName)} · {WebUtility.HtmlEncode(i.PackagingTypeName)}) × {i.Quantity} — ₹{i.TotalPrice:F2}</li>"));

        var body = $@"
            <div style='font-family: Georgia, serif; color: #344B35; background: #F8F4E9; padding: 24px;'>
                <h2 style='margin:0 0 8px;'>MAATIRO – Pure by Nature</h2>
                <p>Dear {WebUtility.HtmlEncode(order.CustomerName)},</p>
                <p>Thank you for your order <strong>{WebUtility.HtmlEncode(order.OrderNumber)}</strong>.</p>
                <ul>{itemsHtml}</ul>
                <p><strong>Subtotal:</strong> ₹{order.Subtotal:F2}<br/>
                   <strong>Discount:</strong> ₹{order.DiscountAmount:F2}<br/>
                   <strong>Shipping:</strong> ₹{order.ShippingCharge:F2}<br/>
                   <strong>Total Paid:</strong> ₹{order.TotalAmount:F2}</p>
                <p>Shipping to: {WebUtility.HtmlEncode(order.HouseFlatNumber)}, {WebUtility.HtmlEncode(order.Street)}, {WebUtility.HtmlEncode(order.Area)}, {WebUtility.HtmlEncode(order.City)}, {WebUtility.HtmlEncode(order.State)} - {WebUtility.HtmlEncode(order.PinCode)}</p>
            </div>";

        await SendEmailAsync(order.CustomerEmail, subject, body, ct);
    }

    public async Task SendPasswordResetAsync(string toEmail, string resetLink, CancellationToken ct = default)
    {
        var subject = "Reset your MAATIRO account password";
        var body = $@"
            <div style='font-family: Georgia, serif; color: #344B35; background: #F8F4E9; padding: 24px;'>
                <h2>MAATIRO Password Reset</h2>
                <p>We received a request to reset your password. Use the link below to set a new password:</p>
                <p><a href='{WebUtility.HtmlEncode(resetLink)}' style='color: #344B35; font-weight: bold;'>Reset Password</a></p>
                <p>If you did not request this, you can safely ignore this email.</p>
            </div>";

        await SendEmailAsync(toEmail, subject, body, ct);
    }

    private async Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken ct)
    {
        if (!IsConfigured)
        {
            _logger.LogInformation("SMTP not configured. Skipped sending email '{Subject}' to {Email}.", subject, toEmail);
            return;
        }

        using var client = new SmtpClient(_settings.SmtpHost, _settings.SmtpPort)
        {
            Credentials = new NetworkCredential(_settings.SmtpUser, _settings.SmtpPassword),
            EnableSsl = _settings.EnableSsl
        };

        using var message = new MailMessage
        {
            From = new MailAddress(_settings.FromEmail, _settings.FromName),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };
        message.To.Add(toEmail);

        await client.SendMailAsync(message, ct);
    }
}
