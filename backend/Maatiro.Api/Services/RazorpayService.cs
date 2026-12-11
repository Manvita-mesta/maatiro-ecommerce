using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Maatiro.Api.Configurations;
using Microsoft.Extensions.Options;

namespace Maatiro.Api.Services;

public interface IRazorpayService
{
    bool IsConfigured { get; }
    string KeyId { get; }
    Task<(bool Success, string? RazorpayOrderId, string? Error)> CreateOrderAsync(decimal amountInInr, string receiptNumber, CancellationToken ct = default);
    bool VerifyPaymentSignature(string razorpayOrderId, string razorpayPaymentId, string razorpaySignature);
    bool VerifyWebhookSignature(string rawPayload, string receivedSignature);
}

public class RazorpayService : IRazorpayService
{
    private readonly RazorpaySettings _settings;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<RazorpayService> _logger;

    public RazorpayService(
        IOptions<RazorpaySettings> settings,
        IHttpClientFactory httpClientFactory,
        ILogger<RazorpayService> logger)
    {
        _settings = settings.Value;
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_settings.KeyId) &&
        !string.IsNullOrWhiteSpace(_settings.KeySecret);

    public string KeyId => _settings.KeyId;

    public async Task<(bool Success, string? RazorpayOrderId, string? Error)> CreateOrderAsync(
        decimal amountInInr,
        string receiptNumber,
        CancellationToken ct = default)
    {
        if (!IsConfigured)
        {
            return (false, null, "Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server.");
        }

        var amountInPaise = (long)Math.Round(amountInInr * 100m, MidpointRounding.AwayFromZero);
        if (amountInPaise <= 0)
        {
            return (false, null, "Order payable amount must be greater than zero.");
        }

        var client = _httpClientFactory.CreateClient("Razorpay");
        var authBytes = Encoding.ASCII.GetBytes($"{_settings.KeyId}:{_settings.KeySecret}");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(authBytes));

        var payload = new
        {
            amount = amountInPaise,
            currency = "INR",
            receipt = receiptNumber,
            payment_capture = 1
        };

        var json = JsonSerializer.Serialize(payload);
        using var response = await client.PostAsync("https://api.razorpay.com/v1/orders", new StringContent(json, Encoding.UTF8, "application/json"), ct);
        var body = await response.Content.ReadAsStringAsync(ct);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogError("Razorpay order creation failed ({Status}): {Body}", response.StatusCode, body);
            return (false, null, "Unable to create Razorpay payment order. Verify Razorpay API credentials.");
        }

        using var doc = JsonDocument.Parse(body);
        if (doc.RootElement.TryGetProperty("id", out var idProp))
        {
            return (true, idProp.GetString(), null);
        }

        return (false, null, "Unexpected response from Razorpay order API.");
    }

    public bool VerifyPaymentSignature(string razorpayOrderId, string razorpayPaymentId, string razorpaySignature)
    {
        if (!IsConfigured || string.IsNullOrWhiteSpace(razorpayOrderId) ||
            string.IsNullOrWhiteSpace(razorpayPaymentId) || string.IsNullOrWhiteSpace(razorpaySignature))
        {
            return false;
        }

        var payload = $"{razorpayOrderId}|{razorpayPaymentId}";
        var expected = ComputeHmacSha256Hex(payload, _settings.KeySecret);
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expected),
            Encoding.UTF8.GetBytes(razorpaySignature.ToLowerInvariant()));
    }

    public bool VerifyWebhookSignature(string rawPayload, string receivedSignature)
    {
        if (string.IsNullOrWhiteSpace(_settings.WebhookSecret) || string.IsNullOrWhiteSpace(receivedSignature))
        {
            return false;
        }

        var expected = ComputeHmacSha256Hex(rawPayload, _settings.WebhookSecret);
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expected),
            Encoding.UTF8.GetBytes(receivedSignature.ToLowerInvariant()));
    }

    private static string ComputeHmacSha256Hex(string data, string secret)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(data));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
