namespace Commerce.Api.Contracts;

public sealed record ProductResponse(
    string Id,
    string Slug,
    string Name,
    string Description,
    string Category,
    string ImageUrl,
    string Color,
    string Material,
    long PriceInPaise,
    long? CompareAtPriceInPaise,
    int StockQuantity,
    bool IsFeatured,
    DateTime CreatedAtUtc);

public sealed record CartItemRequest(string ProductId, int Quantity);

public sealed record CustomerDetailsRequest(string Name, string Email, string Phone);

public sealed record ShippingAddressRequest(
    string Line1,
    string? Line2,
    string City,
    string State,
    string PostalCode,
    string Country);

public sealed record CreateOrderRequest(
    List<CartItemRequest> Items,
    CustomerDetailsRequest Customer,
    ShippingAddressRequest ShippingAddress);

public sealed record CreateOrderResponse(
    string OrderNumber,
    string RazorpayOrderId,
    long AmountInPaise,
    long SubtotalInPaise,
    long ShippingInPaise,
    string Currency,
    string KeyId);

public sealed record VerifyPaymentRequest(
    string OrderNumber,
    string RazorpayOrderId,
    string RazorpayPaymentId,
    string RazorpaySignature);

public sealed record PaymentVerificationResponse(string OrderNumber, string Status);

public sealed record OrderLineResponse(
    string ProductId,
    string ProductName,
    string ProductSlug,
    string ImageUrl,
    long UnitPriceInPaise,
    int Quantity);

public sealed record OrderConfirmationResponse(
    string OrderNumber,
    string Status,
    string Currency,
    long SubtotalInPaise,
    long ShippingInPaise,
    long TotalInPaise,
    DateTime CreatedAtUtc,
    DateTime? PaidAtUtc,
    IReadOnlyList<OrderLineResponse> Items);
