using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;

namespace Commerce.Api.Services;

public sealed class RazorpayService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<RazorpayService> _logger;
    private readonly string? _keyId;
    private readonly string? _keySecret;
    private readonly string? _webhookSecret;

    public RazorpayService(HttpClient httpClient, IConfiguration configuration, ILogger<RazorpayService> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
        _keyId = configuration["RAZORPAY_KEY_ID"];
        _keySecret = configuration["RAZORPAY_KEY_SECRET"];
        _webhookSecret = configuration["RAZORPAY_WEBHOOK_SECRET"];

        var baseUrl = configuration["Razorpay:BaseUrl"] ?? "https://api.razorpay.com/v1/";
        _httpClient.BaseAddress = new Uri(baseUrl.EndsWith('/') ? baseUrl : $"{baseUrl}/", UriKind.Absolute);
        _httpClient.Timeout = TimeSpan.FromSeconds(20);
    }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(_keyId) && !string.IsNullOrWhiteSpace(_keySecret);
    public bool IsWebhookConfigured => !string.IsNullOrWhiteSpace(_webhookSecret);
    public string KeyId => _keyId ?? string.Empty;

    public async Task<string> CreateOrderAsync(
        long amountInPaise,
        string receipt,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            throw new InvalidOperationException("Razorpay credentials are not configured.");
        }

        using var request = new HttpRequestMessage(HttpMethod.Post, "orders");
        var credentials = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{_keyId}:{_keySecret}"));
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", credentials);
        request.Content = JsonContent.Create(new
        {
            amount = amountInPaise,
            currency = "INR",
            receipt,
            notes = new { order_number = receipt }
        });

        try
        {
            using var response = await _httpClient.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Razorpay returned {StatusCode} while creating an order.", (int)response.StatusCode);
                throw new RazorpayRequestException();
            }

            var result = await response.Content.ReadFromJsonAsync<RazorpayOrderResponse>(cancellationToken: cancellationToken);
            if (string.IsNullOrWhiteSpace(result?.Id))
            {
                throw new RazorpayRequestException();
            }

            return result.Id;
        }
        catch (HttpRequestException exception)
        {
            _logger.LogError(exception, "The Razorpay order request could not be completed.");
            throw new RazorpayRequestException();
        }
        catch (TaskCanceledException exception) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogError(exception, "The Razorpay order request timed out.");
            throw new RazorpayRequestException();
        }
    }

    public bool VerifyPaymentSignature(string orderId, string paymentId, string signature)
    {
        if (!IsConfigured || string.IsNullOrWhiteSpace(signature))
        {
            return false;
        }

        return VerifyHmac($"{orderId}|{paymentId}", signature, _keySecret!);
    }

    public bool VerifyWebhookSignature(string payload, string signature)
    {
        if (!IsWebhookConfigured || string.IsNullOrWhiteSpace(signature))
        {
            return false;
        }

        return VerifyHmac(payload, signature, _webhookSecret!);
    }

    private static bool VerifyHmac(string payload, string signature, string secret)
    {
        try
        {
            var expected = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(payload));
            var supplied = Convert.FromHexString(signature);
            return supplied.Length == expected.Length && CryptographicOperations.FixedTimeEquals(supplied, expected);
        }
        catch (FormatException)
        {
            return false;
        }
    }

    private sealed record RazorpayOrderResponse([property: JsonPropertyName("id")] string Id);
}

public sealed class RazorpayRequestException : Exception
{
}
