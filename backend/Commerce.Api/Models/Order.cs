namespace Commerce.Api.Models;

public sealed class Order
{
    public int Id { get; set; }
    public required string OrderNumber { get; set; }
    public required string CustomerName { get; set; }
    public required string CustomerEmail { get; set; }
    public required string CustomerPhone { get; set; }
    public required string AddressLine1 { get; set; }
    public string? AddressLine2 { get; set; }
    public required string City { get; set; }
    public required string State { get; set; }
    public required string PostalCode { get; set; }
    public required string Country { get; set; }
    public long SubtotalInPaise { get; set; }
    public long ShippingInPaise { get; set; }
    public long TotalInPaise { get; set; }
    public string Currency { get; set; } = "INR";
    public string Status { get; set; } = OrderStatuses.PendingPayment;
    public string? RazorpayOrderId { get; set; }
    public string? PaymentId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? PaidAtUtc { get; set; }
    public List<OrderLine> Items { get; set; } = [];
}

public static class OrderStatuses
{
    public const string PendingPayment = "pending_payment";
    public const string Paid = "paid";
    public const string PaymentFailed = "payment_failed";
}
