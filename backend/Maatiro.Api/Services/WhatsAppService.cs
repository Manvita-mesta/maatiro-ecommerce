using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Maatiro.Api.Configurations;
using Maatiro.Api.Entities;
using Microsoft.Extensions.Options;

namespace Maatiro.Api.Services;

public interface IWhatsAppService
{
    bool IsCloudConfigured { get; }
    Task<bool> SendOrderConfirmationAsync(Order order, CancellationToken ct = default);
}

public class WhatsAppService : IWhatsAppService
{
    private readonly WhatsAppSettings _settings;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<WhatsAppService> _logger;

    public WhatsAppService(
        IOptions<WhatsAppSettings> settings,
        IHttpClientFactory httpClientFactory,
        ILogger<WhatsAppService> logger)
    {
        _settings = settings.Value;
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    public bool IsCloudConfigured =>
        !string.IsNullOrWhiteSpace(_settings.CloudApiToken) &&
        !string.IsNullOrWhiteSpace(_settings.PhoneNumberId);

    public async Task<bool> SendOrderConfirmationAsync(Order order, CancellationToken ct = default)
    {
        if (!IsCloudConfigured)
        {
            _logger.LogInformation("WhatsApp Business Cloud API credentials are not configured; skipped automated message for order {OrderNumber}.", order.OrderNumber);
            return false;
        }

        var normalizedPhone = new string(order.CustomerPhone.Where(char.IsDigit).ToArray());
        if (normalizedPhone.Length == 10)
        {
            normalizedPhone = "91" + normalizedPhone;
        }
        if (string.IsNullOrWhiteSpace(normalizedPhone))
        {
            return false;
        }

        var client = _httpClientFactory.CreateClient("WhatsAppCloud");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _settings.CloudApiToken);

        var url = $"https://graph.facebook.com/{_settings.ApiVersion}/{_settings.PhoneNumberId}/messages";
        var payload = new
        {
            messaging_product = "whatsapp",
            to = normalizedPhone,
            type = "text",
            text = new
            {
                preview_url = false,
                body = $"Namaste {order.CustomerName}, thank you for your MAATIRO order {order.OrderNumber} (Total: ₹{order.TotalAmount:F2}). Your payment is confirmed and we will keep you updated."
            }
        };

        var json = JsonSerializer.Serialize(payload);
        using var response = await client.PostAsync(url, new StringContent(json, Encoding.UTF8, "application/json"), ct);
        if (!response.IsSuccessStatusCode)
        {
            var err = await response.Content.ReadAsStringAsync(ct);
            _logger.LogWarning("WhatsApp Cloud API returned {StatusCode}: {Body}", response.StatusCode, err);
            return false;
        }

        return true;
    }
}
