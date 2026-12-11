using Maatiro.Api.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Data;

public class MaatiroDbContext : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>
{
    public MaatiroDbContext(DbContextOptions<MaatiroDbContext> options) : base(options) { }

    public DbSet<Address> Addresses => Set<Address>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<PackagingType> PackagingTypes => Set<PackagingType>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();
    public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();
    public DbSet<Inventory> Inventories => Set<Inventory>();
    public DbSet<InventoryTransaction> InventoryTransactions => Set<InventoryTransaction>();
    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<Wishlist> Wishlists => Set<Wishlist>();
    public DbSet<WishlistItem> WishlistItems => Set<WishlistItem>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Coupon> Coupons => Set<Coupon>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<NewsletterSubscriber> NewsletterSubscribers => Set<NewsletterSubscriber>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<ShippingSettings> ShippingSettings => Set<ShippingSettings>();
    public DbSet<StoreSettings> StoreSettings => Set<StoreSettings>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Category>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.Name).HasMaxLength(120).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(140).IsRequired();
        });

        builder.Entity<PackagingType>(e =>
        {
            e.HasIndex(x => x.Name).IsUnique();
            e.Property(x => x.Name).HasMaxLength(60).IsRequired();
        });

        builder.Entity<Product>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.CategoryId);
            e.Property(x => x.Name).HasMaxLength(200).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(220).IsRequired();
            e.HasOne(x => x.Category)
             .WithMany(c => c.Products)
             .HasForeignKey(x => x.CategoryId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ProductImage>(e =>
        {
            e.HasIndex(x => x.ProductId);
            e.HasOne(x => x.Product)
             .WithMany(p => p.Images)
             .HasForeignKey(x => x.ProductId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ProductVariant>(e =>
        {
            e.HasIndex(x => x.Sku).IsUnique();
            e.HasIndex(x => x.ProductId);
            e.Property(x => x.Price).HasPrecision(12, 2);
            e.Property(x => x.DiscountedPrice).HasPrecision(12, 2);
            e.Property(x => x.Sku).HasMaxLength(80).IsRequired();
            e.HasOne(x => x.Product)
             .WithMany(p => p.Variants)
             .HasForeignKey(x => x.ProductId)
             .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.PackagingType)
             .WithMany(pt => pt.Variants)
             .HasForeignKey(x => x.PackagingTypeId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Inventory>(e =>
        {
            e.HasIndex(x => x.ProductVariantId).IsUnique();
            e.HasOne(x => x.ProductVariant)
             .WithOne(v => v.Inventory)
             .HasForeignKey<Inventory>(x => x.ProductVariantId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<InventoryTransaction>(e =>
        {
            e.HasIndex(x => x.InventoryId);
            e.HasOne(x => x.Inventory)
             .WithMany(i => i.Transactions)
             .HasForeignKey(x => x.InventoryId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Address>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.HasOne(x => x.User)
             .WithMany(u => u.Addresses)
             .HasForeignKey(x => x.UserId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Cart>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => x.SessionId);
            e.HasOne(x => x.User)
             .WithOne(u => u.Cart)
             .HasForeignKey<Cart>(x => x.UserId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CartItem>(e =>
        {
            e.HasIndex(x => new { x.CartId, x.ProductVariantId }).IsUnique();
            e.HasOne(x => x.Cart)
             .WithMany(c => c.Items)
             .HasForeignKey(x => x.CartId)
             .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.ProductVariant)
             .WithMany()
             .HasForeignKey(x => x.ProductVariantId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Wishlist>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => x.SessionId);
            e.HasOne(x => x.User)
             .WithOne(u => u.Wishlist)
             .HasForeignKey<Wishlist>(x => x.UserId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<WishlistItem>(e =>
        {
            e.HasIndex(x => new { x.WishlistId, x.ProductId, x.ProductVariantId }).IsUnique();
            e.HasOne(x => x.Wishlist)
             .WithMany(w => w.Items)
             .HasForeignKey(x => x.WishlistId)
             .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Product)
             .WithMany()
             .HasForeignKey(x => x.ProductId)
             .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.ProductVariant)
             .WithMany()
             .HasForeignKey(x => x.ProductVariantId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<Order>(e =>
        {
            e.HasIndex(x => x.OrderNumber).IsUnique();
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => x.CreatedAt);
            e.Property(x => x.Subtotal).HasPrecision(12, 2);
            e.Property(x => x.DiscountAmount).HasPrecision(12, 2);
            e.Property(x => x.ShippingCharge).HasPrecision(12, 2);
            e.Property(x => x.TotalAmount).HasPrecision(12, 2);
            e.Property(x => x.OrderStatus).HasConversion<string>().HasMaxLength(32);
            e.Property(x => x.PaymentStatus).HasConversion<string>().HasMaxLength(32);
            e.HasOne(x => x.User)
             .WithMany(u => u.Orders)
             .HasForeignKey(x => x.UserId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<OrderItem>(e =>
        {
            e.HasIndex(x => x.OrderId);
            e.Property(x => x.UnitPrice).HasPrecision(12, 2);
            e.Property(x => x.TotalPrice).HasPrecision(12, 2);
            e.HasOne(x => x.Order)
             .WithMany(o => o.Items)
             .HasForeignKey(x => x.OrderId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Payment>(e =>
        {
            e.HasIndex(x => x.OrderId);
            e.HasIndex(x => x.RazorpayOrderId);
            e.HasIndex(x => x.RazorpayPaymentId).IsUnique().HasFilter("\"RazorpayPaymentId\" IS NOT NULL");
            e.Property(x => x.Amount).HasPrecision(12, 2);
            e.HasOne(x => x.Order)
             .WithMany(o => o.Payments)
             .HasForeignKey(x => x.OrderId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Coupon>(e =>
        {
            e.HasIndex(x => x.Code).IsUnique();
            e.Property(x => x.DiscountType).HasConversion<string>().HasMaxLength(24);
            e.Property(x => x.DiscountValue).HasPrecision(12, 2);
            e.Property(x => x.MinOrderAmount).HasPrecision(12, 2);
            e.Property(x => x.MaxDiscountAmount).HasPrecision(12, 2);
        });

        builder.Entity<Review>(e =>
        {
            e.HasIndex(x => x.ProductId);
            e.HasOne(x => x.Product)
             .WithMany(p => p.Reviews)
             .HasForeignKey(x => x.ProductId)
             .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.User)
             .WithMany(u => u.Reviews)
             .HasForeignKey(x => x.UserId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<NewsletterSubscriber>(e =>
        {
            e.HasIndex(x => x.Email).IsUnique();
        });

        builder.Entity<ShippingSettings>(e =>
        {
            e.Property(x => x.FlatRate).HasPrecision(12, 2);
            e.Property(x => x.FreeShippingThreshold).HasPrecision(12, 2);
        });
    }
}
