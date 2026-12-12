namespace Commerce.Api.Models;

public sealed class Product
{
    public required string Id { get; set; }
    public required string Slug { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }
    public required string Category { get; set; }
    public required string ImageUrl { get; set; }
    public required string Color { get; set; }
    public required string Material { get; set; }
    public long PriceInPaise { get; set; }
    public long? CompareAtPriceInPaise { get; set; }
    public int StockQuantity { get; set; }
    public bool IsFeatured { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}
