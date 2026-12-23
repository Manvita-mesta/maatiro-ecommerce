using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Maatiro.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Controllers;

[Authorize(Roles = "Admin")]
[Route("api/admin")]
public class AdminController : BaseApiController
{
    private readonly MaatiroDbContext _db;
    private readonly UserManager<AppUser> _userManager;
    private readonly IWebHostEnvironment _env;

    public AdminController(MaatiroDbContext db, UserManager<AppUser> userManager, IWebHostEnvironment env)
    {
        _db = db;
        _userManager = userManager;
        _env = env;
    }

    [HttpGet("dashboard")]
    public async Task<ActionResult<AdminDashboardStatsDto>> GetDashboard(CancellationToken ct)
    {
        var totalOrders = await _db.Orders.CountAsync(ct);
        var totalRevenue = await _db.Orders
            .Where(o => o.PaymentStatus == PaymentStatus.Paid)
            .SumAsync(o => (decimal?)o.TotalAmount, ct) ?? 0m;
        var totalCustomers = await _db.Users.CountAsync(ct);
        var totalProducts = await _db.Products.CountAsync(ct);
        var pendingOrders = await _db.Orders.CountAsync(o => o.OrderStatus == OrderStatus.Pending || o.OrderStatus == OrderStatus.Confirmed, ct);
        var lowStock = await _db.Inventories.CountAsync(i => i.StockQuantity <= i.LowStockThreshold, ct);
        var unpricedVariants = await _db.ProductVariants.CountAsync(v => v.IsActive && (!v.Price.HasValue || v.Price <= 0), ct);

        var recentOrders = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .OrderByDescending(o => o.CreatedAt)
            .Take(8)
            .ToListAsync(ct);

        return Ok(new AdminDashboardStatsDto(
            totalOrders,
            totalRevenue,
            totalCustomers,
            totalProducts,
            pendingOrders,
            lowStock,
            unpricedVariants,
            recentOrders.Select(o => o.ToDto()).ToList()
        ));
    }

    [HttpGet("products")]
    public async Task<ActionResult<List<ProductDto>>> GetAllProducts(CancellationToken ct)
    {
        var products = await _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Variants).ThenInclude(v => v.PackagingType)
            .Include(p => p.Variants).ThenInclude(v => v.Inventory)
            .Include(p => p.Reviews)
            .OrderBy(p => p.Name)
            .ToListAsync(ct);

        return Ok(products.Select(p => p.ToDto()).ToList());
    }

    [HttpPost("products")]
    public async Task<ActionResult<ProductDto>> CreateProduct([FromBody] UpsertProductRequest req, CancellationToken ct)
    {
        var slug = GenerateSlug(string.IsNullOrWhiteSpace(req.Slug) ? req.Name : req.Slug);
        if (await _db.Products.AnyAsync(p => p.Slug == slug, ct))
            slug = $"{slug}-{Guid.NewGuid().ToString("N")[..4]}";

        var product = new Product
        {
            CategoryId = req.CategoryId,
            Name = req.Name.Trim(),
            Slug = slug,
            ShortDescription = req.ShortDescription?.Trim(),
            Description = req.Description?.Trim(),
            Ingredients = req.Ingredients?.Trim(),
            UsageInstructions = req.UsageInstructions?.Trim(),
            AdditionalInfo = req.AdditionalInfo?.Trim(),
            IsFeatured = req.IsFeatured,
            IsActive = req.IsActive
        };

        foreach (var img in req.Images)
        {
            product.Images.Add(new ProductImage
            {
                ImageUrl = img.ImageUrl.Trim(),
                AltText = img.AltText?.Trim(),
                ImageType = img.ImageType,
                DisplayOrder = img.DisplayOrder,
                IsPrimary = img.IsPrimary
            });
        }

        foreach (var v in req.Variants)
        {
            product.Variants.Add(new ProductVariant
            {
                PackagingTypeId = v.PackagingTypeId,
                VariantName = v.VariantName.Trim(),
                PackSizeLabel = v.PackSizeLabel?.Trim(),
                WeightOrVolume = v.WeightOrVolume?.Trim(),
                UnitsPerPack = Math.Max(1, v.UnitsPerPack),
                NumberOfItems = Math.Max(1, v.NumberOfItems),
                Price = v.Price,
                DiscountedPrice = v.DiscountedPrice,
                Sku = string.IsNullOrWhiteSpace(v.Sku) ? $"MAA-{Guid.NewGuid().ToString("N")[..6].ToUpper()}" : v.Sku.Trim().ToUpperInvariant(),
                PackagingImageUrl = v.PackagingImageUrl?.Trim(),
                IsDefault = v.IsDefault,
                IsActive = v.IsActive,
                Inventory = new Inventory
                {
                    StockQuantity = Math.Max(0, v.StockQuantity),
                    LowStockThreshold = Math.Max(0, v.LowStockThreshold)
                }
            });
        }

        _db.Products.Add(product);
        await _db.SaveChangesAsync(ct);

        var created = await LoadProductAsync(product.Id, ct);
        return Ok(created!.ToDto());
    }

    [HttpPut("products/{id:guid}")]
    public async Task<ActionResult<ProductDto>> UpdateProduct(Guid id, [FromBody] UpsertProductRequest req, CancellationToken ct)
    {
        var product = await _db.Products
            .Include(p => p.Images)
            .Include(p => p.Variants).ThenInclude(v => v.Inventory)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product == null) return NotFound();

        product.CategoryId = req.CategoryId;
        product.Name = req.Name.Trim();
        if (!string.IsNullOrWhiteSpace(req.Slug))
        {
            var newSlug = GenerateSlug(req.Slug);
            if (newSlug != product.Slug && !await _db.Products.AnyAsync(p => p.Slug == newSlug && p.Id != id, ct))
                product.Slug = newSlug;
        }
        product.ShortDescription = req.ShortDescription?.Trim();
        product.Description = req.Description?.Trim();
        product.Ingredients = req.Ingredients?.Trim();
        product.UsageInstructions = req.UsageInstructions?.Trim();
        product.AdditionalInfo = req.AdditionalInfo?.Trim();
        product.IsFeatured = req.IsFeatured;
        product.IsActive = req.IsActive;
        product.UpdatedAt = DateTime.UtcNow;

        // Replace images cleanly
        _db.ProductImages.RemoveRange(product.Images);
        foreach (var img in req.Images)
        {
            _db.ProductImages.Add(new ProductImage
            {
                ProductId = product.Id,
                ImageUrl = img.ImageUrl.Trim(),
                AltText = img.AltText?.Trim(),
                ImageType = img.ImageType,
                DisplayOrder = img.DisplayOrder,
                IsPrimary = img.IsPrimary
            });
        }

        // Update or add variants; deactivate removed ones safely if referenced by orders
        var incomingIds = req.Variants.Where(v => v.Id.HasValue).Select(v => v.Id!.Value).ToHashSet();
        foreach (var existingV in product.Variants.ToList())
        {
            if (!incomingIds.Contains(existingV.Id))
            {
                var usedInOrder = await _db.OrderItems.AnyAsync(oi => oi.ProductVariantId == existingV.Id, ct);
                if (usedInOrder)
                    existingV.IsActive = false;
                else
                    _db.ProductVariants.Remove(existingV);
            }
        }

        foreach (var vReq in req.Variants)
        {
            var existing = vReq.Id.HasValue ? product.Variants.FirstOrDefault(v => v.Id == vReq.Id.Value) : null;
            if (existing != null)
            {
                existing.PackagingTypeId = vReq.PackagingTypeId;
                existing.VariantName = vReq.VariantName.Trim();
                existing.PackSizeLabel = vReq.PackSizeLabel?.Trim();
                existing.WeightOrVolume = vReq.WeightOrVolume?.Trim();
                existing.UnitsPerPack = Math.Max(1, vReq.UnitsPerPack);
                existing.NumberOfItems = Math.Max(1, vReq.NumberOfItems);
                existing.Price = vReq.Price;
                existing.DiscountedPrice = vReq.DiscountedPrice;
                existing.Sku = vReq.Sku.Trim().ToUpperInvariant();
                existing.PackagingImageUrl = vReq.PackagingImageUrl?.Trim();
                existing.IsDefault = vReq.IsDefault;
                existing.IsActive = vReq.IsActive;
                existing.UpdatedAt = DateTime.UtcNow;

                if (existing.Inventory == null)
                {
                    _db.Inventories.Add(new Inventory
                    {
                        ProductVariantId = existing.Id,
                        StockQuantity = Math.Max(0, vReq.StockQuantity),
                        LowStockThreshold = Math.Max(0, vReq.LowStockThreshold)
                    });
                }
                else
                {
                    existing.Inventory.StockQuantity = Math.Max(0, vReq.StockQuantity);
                    existing.Inventory.LowStockThreshold = Math.Max(0, vReq.LowStockThreshold);
                    existing.Inventory.UpdatedAt = DateTime.UtcNow;
                }
            }
            else
            {
                _db.ProductVariants.Add(new ProductVariant
                {
                    ProductId = product.Id,
                    PackagingTypeId = vReq.PackagingTypeId,
                    VariantName = vReq.VariantName.Trim(),
                    PackSizeLabel = vReq.PackSizeLabel?.Trim(),
                    WeightOrVolume = vReq.WeightOrVolume?.Trim(),
                    UnitsPerPack = Math.Max(1, vReq.UnitsPerPack),
                    NumberOfItems = Math.Max(1, vReq.NumberOfItems),
                    Price = vReq.Price,
                    DiscountedPrice = vReq.DiscountedPrice,
                    Sku = string.IsNullOrWhiteSpace(vReq.Sku) ? $"MAA-{Guid.NewGuid().ToString("N")[..6].ToUpper()}" : vReq.Sku.Trim().ToUpperInvariant(),
                    PackagingImageUrl = vReq.PackagingImageUrl?.Trim(),
                    IsDefault = vReq.IsDefault,
                    IsActive = vReq.IsActive,
                    Inventory = new Inventory
                    {
                        StockQuantity = Math.Max(0, vReq.StockQuantity),
                        LowStockThreshold = Math.Max(0, vReq.LowStockThreshold)
                    }
                });
            }
        }

        await _db.SaveChangesAsync(ct);
        var updated = await LoadProductAsync(product.Id, ct);
        return Ok(updated!.ToDto());
    }

    [HttpPatch("products/{id:guid}/toggle-active")]
    public async Task<IActionResult> ToggleProductActive(Guid id, CancellationToken ct)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (product == null) return NotFound();
        product.IsActive = !product.IsActive;
        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(new { product.Id, product.IsActive });
    }

    [HttpDelete("products/{id:guid}")]
    public async Task<IActionResult> DeleteProduct(Guid id, CancellationToken ct)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (product == null) return NotFound();

        var hasOrders = await _db.OrderItems.AnyAsync(oi => oi.ProductId == id, ct);
        if (hasOrders)
        {
            product.IsActive = false;
            product.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
            return Ok(new { message = "Product archived because it has existing orders." });
        }

        _db.Products.Remove(product);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("categories")]
    public async Task<ActionResult<List<Category>>> GetCategories(CancellationToken ct)
    {
        return Ok(await _db.Categories.OrderBy(c => c.DisplayOrder).ToListAsync(ct));
    }

    [HttpPost("categories")]
    public async Task<ActionResult<Category>> CreateCategory([FromBody] UpsertCategoryRequest req, CancellationToken ct)
    {
        var cat = new Category
        {
            Name = req.Name.Trim(),
            Slug = GenerateSlug(string.IsNullOrWhiteSpace(req.Slug) ? req.Name : req.Slug),
            Description = req.Description.Trim(),
            ImageUrl = req.ImageUrl?.Trim(),
            DisplayOrder = req.DisplayOrder,
            IsActive = req.IsActive
        };
        _db.Categories.Add(cat);
        await _db.SaveChangesAsync(ct);
        return Ok(cat);
    }

    [HttpPut("categories/{id:guid}")]
    public async Task<ActionResult<Category>> UpdateCategory(Guid id, [FromBody] UpsertCategoryRequest req, CancellationToken ct)
    {
        var cat = await _db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (cat == null) return NotFound();
        cat.Name = req.Name.Trim();
        cat.Description = req.Description.Trim();
        cat.ImageUrl = req.ImageUrl?.Trim();
        cat.DisplayOrder = req.DisplayOrder;
        cat.IsActive = req.IsActive;
        cat.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(cat);
    }

    [HttpGet("inventory")]
    public async Task<IActionResult> GetInventory(CancellationToken ct)
    {
        var items = await _db.ProductVariants
            .AsNoTracking()
            .Include(v => v.Product)
            .Include(v => v.PackagingType)
            .Include(v => v.Inventory)
            .OrderBy(v => v.Product.Name)
            .ThenBy(v => v.UnitsPerPack)
            .Select(v => new
            {
                variantId = v.Id,
                productId = v.ProductId,
                productName = v.Product.Name,
                variantName = v.VariantName,
                packagingType = v.PackagingType.Name,
                packSizeLabel = v.PackSizeLabel,
                weightOrVolume = v.WeightOrVolume,
                sku = v.Sku,
                price = v.Price,
                discountedPrice = v.DiscountedPrice,
                stockQuantity = v.Inventory != null ? v.Inventory.StockQuantity : 0,
                lowStockThreshold = v.Inventory != null ? v.Inventory.LowStockThreshold : 5,
                isLowStock = v.Inventory == null || v.Inventory.StockQuantity <= v.Inventory.LowStockThreshold,
                isOutOfStock = v.Inventory == null || v.Inventory.StockQuantity <= 0,
                updatedAt = v.Inventory != null ? v.Inventory.UpdatedAt : v.UpdatedAt
            })
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpPost("inventory/adjust")]
    public async Task<IActionResult> AdjustInventory([FromBody] AdjustInventoryRequest req, CancellationToken ct)
    {
        var inv = await _db.Inventories.FirstOrDefaultAsync(i => i.ProductVariantId == req.ProductVariantId, ct);
        if (inv == null)
        {
            inv = new Inventory
            {
                ProductVariantId = req.ProductVariantId,
                StockQuantity = Math.Max(0, req.NewStockQuantity),
                LowStockThreshold = req.LowStockThreshold ?? 5
            };
            _db.Inventories.Add(inv);
            await _db.SaveChangesAsync(ct);
        }
        else
        {
            var delta = Math.Max(0, req.NewStockQuantity) - inv.StockQuantity;
            inv.StockQuantity = Math.Max(0, req.NewStockQuantity);
            if (req.LowStockThreshold.HasValue) inv.LowStockThreshold = Math.Max(0, req.LowStockThreshold.Value);
            inv.UpdatedAt = DateTime.UtcNow;
            _db.InventoryTransactions.Add(new InventoryTransaction
            {
                InventoryId = inv.Id,
                QuantityChange = delta,
                BalanceAfter = inv.StockQuantity,
                Reason = req.Reason
            });
            await _db.SaveChangesAsync(ct);
        }

        return Ok(new { inv.ProductVariantId, inv.StockQuantity, inv.LowStockThreshold });
    }

    [HttpGet("orders")]
    public async Task<ActionResult<List<OrderDto>>> GetOrders([FromQuery] string? status, [FromQuery] string? search, CancellationToken ct)
    {
        var q = _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<OrderStatus>(status, true, out var parsedStatus))
        {
            q = q.Where(o => o.OrderStatus == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            q = q.Where(o =>
                o.OrderNumber.ToLower().Contains(term) ||
                o.CustomerName.ToLower().Contains(term) ||
                o.CustomerEmail.ToLower().Contains(term) ||
                o.CustomerPhone.ToLower().Contains(term));
        }

        var orders = await q.OrderByDescending(o => o.CreatedAt).ToListAsync(ct);
        return Ok(orders.Select(o => o.ToDto()).ToList());
    }

    [HttpPut("orders/{id:guid}/status")]
    public async Task<ActionResult<OrderDto>> UpdateOrderStatus(Guid id, [FromBody] UpdateOrderStatusRequest req, CancellationToken ct)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == id, ct);

        if (order == null) return NotFound();
        if (!Enum.TryParse<OrderStatus>(req.OrderStatus, true, out var nextStatus))
            return BadRequest(new { error = "Invalid order status." });

        var prevStatus = order.OrderStatus;
        if (prevStatus == OrderStatus.Delivered && nextStatus == OrderStatus.Cancelled)
            return BadRequest(new { error = "Delivered orders cannot be cancelled." });

        using var tx = await _db.Database.BeginTransactionAsync(ct);

        if (nextStatus == OrderStatus.Cancelled && prevStatus != OrderStatus.Cancelled && order.PaymentStatus == PaymentStatus.Paid)
        {
            foreach (var item in order.Items)
            {
                var inv = await _db.Inventories.FirstOrDefaultAsync(i => i.ProductVariantId == item.ProductVariantId, ct);
                if (inv != null)
                {
                    inv.StockQuantity += item.Quantity;
                    inv.UpdatedAt = DateTime.UtcNow;
                    _db.InventoryTransactions.Add(new InventoryTransaction
                    {
                        InventoryId = inv.Id,
                        QuantityChange = item.Quantity,
                        BalanceAfter = inv.StockQuantity,
                        Reason = "OrderCancelled",
                        ReferenceId = order.OrderNumber
                    });
                }
            }
        }

        order.OrderStatus = nextStatus;
        if (req.TrackingNumber != null) order.TrackingNumber = req.TrackingNumber.Trim();
        if (req.ShippingCarrier != null) order.ShippingCarrier = req.ShippingCarrier.Trim();
        if (req.Notes != null) order.Notes = req.Notes.Trim();
        order.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Ok(order.ToDto());
    }

    [HttpGet("customers")]
    public async Task<IActionResult> GetCustomers([FromQuery] string? search, CancellationToken ct)
    {
        var q = _db.Users.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            q = q.Where(u => u.FullName.ToLower().Contains(term) || (u.Email != null && u.Email.ToLower().Contains(term)));
        }

        var users = await q
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                u.PhoneNumber,
                u.IsActive,
                u.CreatedAt,
                OrderCount = u.Orders.Count,
                TotalSpent = u.Orders.Where(o => o.PaymentStatus == PaymentStatus.Paid).Sum(o => (decimal?)o.TotalAmount) ?? 0m
            })
            .ToListAsync(ct);

        return Ok(users);
    }

    [HttpGet("customers/{id:guid}/orders")]
    public async Task<ActionResult<List<OrderDto>>> GetCustomerOrders(Guid id, CancellationToken ct)
    {
        var orders = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Payments)
            .Where(o => o.UserId == id)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);

        return Ok(orders.Select(o => o.ToDto()).ToList());
    }

    [HttpPatch("customers/{id:guid}/toggle-active")]
    public async Task<IActionResult> ToggleCustomerActive(Guid id)
    {
        var user = await _userManager.FindByIdAsync(id.ToString());
        if (user == null) return NotFound();
        user.IsActive = !user.IsActive;
        user.UpdatedAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);
        return Ok(new { user.Id, user.IsActive });
    }

    [HttpGet("coupons")]
    public async Task<ActionResult<List<Coupon>>> GetCoupons(CancellationToken ct)
    {
        return Ok(await _db.Coupons.OrderByDescending(c => c.CreatedAt).ToListAsync(ct));
    }

    [HttpPost("coupons")]
    public async Task<ActionResult<Coupon>> CreateCoupon([FromBody] UpsertCouponRequest req, CancellationToken ct)
    {
        var code = req.Code.Trim().ToUpperInvariant();
        if (await _db.Coupons.AnyAsync(c => c.Code == code, ct))
            return Conflict(new { error = "Coupon code already exists." });

        var coupon = new Coupon
        {
            Code = code,
            Description = req.Description?.Trim(),
            DiscountType = Enum.Parse<DiscountType>(req.DiscountType, true),
            DiscountValue = req.DiscountValue,
            MinOrderAmount = req.MinOrderAmount,
            MaxDiscountAmount = req.MaxDiscountAmount,
            UsageLimit = req.UsageLimit,
            ExpiresAt = req.ExpiresAt,
            IsActive = req.IsActive
        };
        _db.Coupons.Add(coupon);
        await _db.SaveChangesAsync(ct);
        return Ok(coupon);
    }

    [HttpDelete("coupons/{id:guid}")]
    public async Task<IActionResult> DeleteCoupon(Guid id, CancellationToken ct)
    {
        var coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (coupon == null) return NotFound();
        _db.Coupons.Remove(coupon);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("reviews")]
    public async Task<IActionResult> GetReviews(CancellationToken ct)
    {
        var list = await _db.Reviews
            .AsNoTracking()
            .Include(r => r.Product)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                r.Id,
                r.ProductId,
                ProductName = r.Product.Name,
                r.AuthorName,
                r.Rating,
                r.Title,
                r.Comment,
                r.IsApproved,
                r.IsVerifiedPurchase,
                r.CreatedAt
            })
            .ToListAsync(ct);

        return Ok(list);
    }

    [HttpPatch("reviews/{id:guid}/approve")]
    public async Task<IActionResult> ToggleApproveReview(Guid id, CancellationToken ct)
    {
        var r = await _db.Reviews.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (r == null) return NotFound();
        r.IsApproved = !r.IsApproved;
        await _db.SaveChangesAsync(ct);
        return Ok(new { r.Id, r.IsApproved });
    }

    [HttpDelete("reviews/{id:guid}")]
    public async Task<IActionResult> DeleteReview(Guid id, CancellationToken ct)
    {
        var r = await _db.Reviews.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (r == null) return NotFound();
        _db.Reviews.Remove(r);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("subscribers")]
    public async Task<ActionResult<List<NewsletterSubscriber>>> GetSubscribers(CancellationToken ct)
    {
        return Ok(await _db.NewsletterSubscribers.OrderByDescending(s => s.SubscribedAt).ToListAsync(ct));
    }

    [HttpGet("messages")]
    public async Task<ActionResult<List<ContactMessage>>> GetMessages(CancellationToken ct)
    {
        return Ok(await _db.ContactMessages.OrderByDescending(m => m.CreatedAt).ToListAsync(ct));
    }

    [HttpPatch("messages/{id:guid}/read")]
    public async Task<IActionResult> MarkMessageRead(Guid id, CancellationToken ct)
    {
        var msg = await _db.ContactMessages.FirstOrDefaultAsync(m => m.Id == id, ct);
        if (msg == null) return NotFound();
        msg.IsRead = !msg.IsRead;
        await _db.SaveChangesAsync(ct);
        return Ok(new { msg.Id, msg.IsRead });
    }

    [HttpPut("shipping")]
    public async Task<ActionResult<ShippingSettings>> UpdateShipping([FromBody] UpdateShippingSettingsRequest req, CancellationToken ct)
    {
        var s = await _db.ShippingSettings.FirstOrDefaultAsync(ct) ?? new ShippingSettings();
        s.FlatRate = Math.Max(0, req.FlatRate);
        s.FreeShippingThreshold = Math.Max(0, req.FreeShippingThreshold);
        s.IsFreeShippingEnabled = req.IsFreeShippingEnabled;
        s.EstimatedDeliveryDays = req.EstimatedDeliveryDays?.Trim();
        s.UpdatedAt = DateTime.UtcNow;

        if (_db.Entry(s).State == EntityState.Detached) _db.ShippingSettings.Add(s);
        await _db.SaveChangesAsync(ct);
        return Ok(s);
    }

    [HttpPut("store-settings")]
    public async Task<ActionResult<StoreSettings>> UpdateStoreSettings([FromBody] UpdateStoreSettingsRequest req, CancellationToken ct)
    {
        var s = await _db.StoreSettings.FirstOrDefaultAsync(ct) ?? new StoreSettings();
        s.BrandName = req.BrandName.Trim();
        s.Tagline = req.Tagline.Trim();
        s.AnnouncementText = req.AnnouncementText.Trim();
        s.HeroHeading = req.HeroHeading.Trim();
        s.HeroSubheading = req.HeroSubheading.Trim();
        s.HeroImageUrl = req.HeroImageUrl?.Trim();
        s.PromotionalBannerTitle = req.PromotionalBannerTitle.Trim();
        s.PromotionalBannerSubtitle = req.PromotionalBannerSubtitle.Trim();
        s.PromotionalBannerImageUrl = req.PromotionalBannerImageUrl?.Trim();
        s.BrandStoryHeading = req.BrandStoryHeading.Trim();
        s.BrandStoryContent = req.BrandStoryContent.Trim();
        s.BusinessAddress = req.BusinessAddress.Trim();
        s.BusinessHours = req.BusinessHours.Trim();
        s.ContactEmail = req.ContactEmail?.Trim();
        s.ContactPhone = req.ContactPhone?.Trim();
        s.WhatsAppNumber = req.WhatsAppNumber?.Trim();
        s.InstagramHandle = req.InstagramHandle.Trim();
        s.InstagramUrl = req.InstagramUrl.Trim();
        s.GoogleMapsEmbedUrl = req.GoogleMapsEmbedUrl?.Trim();
        s.IsWhatsAppCloudEnabled = req.IsWhatsAppCloudEnabled;
        s.UpdatedAt = DateTime.UtcNow;

        if (_db.Entry(s).State == EntityState.Detached) _db.StoreSettings.Add(s);
        await _db.SaveChangesAsync(ct);
        return Ok(s);
    }

    [HttpPost("upload-image")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadImage(IFormFile file, CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { error = "No file uploaded." });

        if (file.Length > 5 * 1024 * 1024)
            return BadRequest(new { error = "File exceeds 5MB limit." });

        var allowed = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { ".jpg", ".jpeg", ".png", ".webp" };
        var ext = Path.GetExtension(file.FileName);
        if (!allowed.Contains(ext))
            return BadRequest(new { error = "Only .jpg, .jpeg, .png, and .webp images are allowed." });

        var uploadsDir = Path.Combine(_env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot"), "uploads");
        Directory.CreateDirectory(uploadsDir);

        var fileName = $"{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
        var fullPath = Path.Combine(uploadsDir, fileName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, ct);
        }

        return Ok(new { url = $"/uploads/{fileName}" });
    }

    private async Task<Product?> LoadProductAsync(Guid id, CancellationToken ct)
    {
        return await _db.Products
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Variants).ThenInclude(v => v.PackagingType)
            .Include(p => p.Variants).ThenInclude(v => v.Inventory)
            .Include(p => p.Reviews)
            .FirstOrDefaultAsync(p => p.Id == id, ct);
    }

    private static string GenerateSlug(string input)
    {
        var chars = input.Trim().ToLowerInvariant()
            .Select(c => char.IsLetterOrDigit(c) ? c : '-')
            .ToArray();
        var raw = new string(chars);
        while (raw.Contains("--")) raw = raw.Replace("--", "-");
        return raw.Trim('-');
    }
}
