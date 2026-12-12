namespace Commerce.Api.Models;

public sealed class OrderLine
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public required string ProductId { get; set; }
    public required string ProductName { get; set; }
    public required string ProductSlug { get; set; }
    public required string ImageUrl { get; set; }
    public long UnitPriceInPaise { get; set; }
    public int Quantity { get; set; }
    public Order? Order { get; set; }
}
