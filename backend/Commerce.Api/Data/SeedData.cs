using Commerce.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Commerce.Api.Data;

public static class SeedData
{
    public static async Task InitializeAsync(CommerceDbContext database, CancellationToken cancellationToken = default)
    {
        await database.Database.EnsureCreatedAsync(cancellationToken);

        if (await database.Products.AnyAsync(cancellationToken))
        {
            return;
        }

        var now = DateTime.UtcNow;
        database.Products.AddRange(
            new Product
            {
                Id = "rove-transit-pack",
                Slug = "transit-rolltop-pack",
                Name = "Transit rolltop pack",
                Description = "A weather-ready 22L carry pack with a padded laptop sleeve, quick-access front pocket, and a rolltop that gives you room for the long way home.",
                Category = "Bags",
                ImageUrl = "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=85",
                Color = "Moss / black",
                Material = "Recycled ripstop nylon",
                PriceInPaise = 549000,
                CompareAtPriceInPaise = null,
                StockQuantity = 18,
                IsFeatured = true,
                CreatedAtUtc = now.AddDays(-1)
            },
            new Product
            {
                Id = "rove-wayfarer-sling",
                Slug = "wayfarer-sling",
                Name = "Wayfarer sling",
                Description = "A compact crossbody for the things you reach for most, with a wide strap, two internal pockets, and a water-resistant shell.",
                Category = "Bags",
                ImageUrl = "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=85",
                Color = "Cobalt",
                Material = "Recycled 600D polyester",
                PriceInPaise = 265000,
                CompareAtPriceInPaise = null,
                StockQuantity = 24,
                IsFeatured = true,
                CreatedAtUtc = now.AddDays(-3)
            },
            new Product
            {
                Id = "rove-weekender-duffel",
                Slug = "weekender-duffel",
                Name = "Weekender duffel",
                Description = "A 32L holdall that opens wide, carries comfortably, and has a separate shoe pocket for the trip back.",
                Category = "Bags",
                ImageUrl = "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=1200&q=85",
                Color = "Ink",
                Material = "Recycled canvas blend",
                PriceInPaise = 489000,
                CompareAtPriceInPaise = 529000,
                StockQuantity = 11,
                IsFeatured = true,
                CreatedAtUtc = now.AddDays(-5)
            },
            new Product
            {
                Id = "rove-field-bottle",
                Slug = "field-bottle-750",
                Name = "Field bottle, 750 ml",
                Description = "Double-wall stainless steel keeps a cold drink cold through the afternoon. The slim shape slips into most pack side pockets.",
                Category = "Bottles",
                ImageUrl = "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1200&q=85",
                Color = "Mineral green",
                Material = "18/8 stainless steel",
                PriceInPaise = 129000,
                CompareAtPriceInPaise = null,
                StockQuantity = 42,
                IsFeatured = true,
                CreatedAtUtc = now.AddDays(-2)
            },
            new Product
            {
                Id = "rove-cable-roll",
                Slug = "cable-roll-organizer",
                Name = "Cable roll organizer",
                Description = "A soft, fold-flat roll for chargers, earbuds, and the small cables that always end up at the bottom of a bag.",
                Category = "Organizers",
                ImageUrl = "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1200&q=85",
                Color = "Trail lime",
                Material = "Recycled ripstop nylon",
                PriceInPaise = 89000,
                CompareAtPriceInPaise = null,
                StockQuantity = 36,
                IsFeatured = false,
                CreatedAtUtc = now.AddDays(-6)
            },
            new Product
            {
                Id = "rove-dayline-tote",
                Slug = "dayline-tote",
                Name = "Dayline tote",
                Description = "An easy 16L tote with a reinforced base, a key clip, and a sleeve that keeps a notebook upright on the commute.",
                Category = "Bags",
                ImageUrl = "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=1200&q=85",
                Color = "Stone",
                Material = "Recycled cotton canvas",
                PriceInPaise = 199000,
                CompareAtPriceInPaise = null,
                StockQuantity = 29,
                IsFeatured = false,
                CreatedAtUtc = now.AddDays(-8)
            },
            new Product
            {
                Id = "rove-tech-pouch",
                Slug = "tech-pouch-mini",
                Name = "Tech pouch mini",
                Description = "A padded pocket for a power bank and everyday tech, sized to move between your work bag and weekend pack.",
                Category = "Organizers",
                ImageUrl = "https://images.unsplash.com/photo-1622560480654-d96214fdc887?auto=format&fit=crop&w=1200&q=85",
                Color = "Periwinkle",
                Material = "Recycled polyester shell",
                PriceInPaise = 109000,
                CompareAtPriceInPaise = null,
                StockQuantity = 31,
                IsFeatured = false,
                CreatedAtUtc = now.AddDays(-10)
            },
            new Product
            {
                Id = "rove-laptop-sleeve",
                Slug = "everyday-laptop-sleeve",
                Name = "Everyday laptop sleeve",
                Description = "A lightly padded 14-inch sleeve with a soft lining and a front slip pocket for the papers you still like to carry.",
                Category = "Organizers",
                ImageUrl = "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=85",
                Color = "Deep pine",
                Material = "Recycled felt and canvas",
                PriceInPaise = 185000,
                CompareAtPriceInPaise = null,
                StockQuantity = 16,
                IsFeatured = false,
                CreatedAtUtc = now.AddDays(-12)
            });

        await database.SaveChangesAsync(cancellationToken);
    }
}
