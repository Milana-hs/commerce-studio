using Commerce.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Commerce.Api.Data;

public sealed class CommerceDbContext(DbContextOptions<CommerceDbContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderLine> OrderLines => Set<OrderLine>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(product => product.Id);
            entity.HasIndex(product => product.Slug).IsUnique();
            entity.Property(product => product.Name).HasMaxLength(120);
            entity.Property(product => product.Category).HasMaxLength(48);
            entity.Property(product => product.ImageUrl).HasMaxLength(600);
            entity.Property(product => product.Material).HasMaxLength(120);
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(order => order.Id);
            entity.HasIndex(order => order.OrderNumber).IsUnique();
            entity.HasIndex(order => order.RazorpayOrderId);
            entity.Property(order => order.OrderNumber).HasMaxLength(40);
            entity.Property(order => order.CustomerEmail).HasMaxLength(254);
            entity.Property(order => order.Status).HasMaxLength(32);
            entity.HasMany(order => order.Items)
                .WithOne(line => line.Order)
                .HasForeignKey(line => line.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<OrderLine>(entity =>
        {
            entity.HasKey(line => line.Id);
            entity.Property(line => line.ProductName).HasMaxLength(120);
        });
    }
}
