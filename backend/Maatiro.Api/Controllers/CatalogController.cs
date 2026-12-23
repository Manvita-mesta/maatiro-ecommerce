using Maatiro.Api.Data;
using Maatiro.Api.DTOs;
using Maatiro.Api.Entities;
using Maatiro.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Controllers;

[Route("api/catalog")]
public class CatalogController : BaseApiController
{
    private readonly MaatiroDbContext _db;

    public CatalogController(MaatiroDbContext db)
    {
        _db = db;
    }

    [HttpGet("categories")]
    public async Task<ActionResult<List<CategoryDto>>> GetCategories(CancellationToken ct)
    {
        var categories = await _db.Categories
            .Where(c => c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .Select(c => new CategoryDto(
                c.Id,
                c.Name,
                c.Slug,
                c.Description,
                c.ImageUrl,
                c.DisplayOrder,
                c.Products.Count(p => p.IsActive)))
            .ToListAsync(ct);

        return Ok(categories);
    }

    [HttpGet("packaging-types")]
    public async Task<ActionResult<List<PackagingTypeDto>>> GetPackagingTypes(CancellationToken ct)
    {
        var types = await _db.PackagingTypes
            .Where(p => p.IsActive)
            .OrderBy(p => p.Name)
            .Select(p => new PackagingTypeDto(p.Id, p.Name, p.Description, p.IconKey))
            .ToListAsync(ct);
        return Ok(types);
    }

    [HttpGet("products")]
    public async Task<ActionResult<PagedResult<ProductDto>>> GetProducts([FromQuery] ProductQueryParams query, CancellationToken ct)
    {
        var q = _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Variants).ThenInclude(v => v.PackagingType)
            .Include(p => p.Variants).ThenInclude(v => v.Inventory)
            .Include(p => p.Reviews)
            .Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(query.Category))
        {
            var catSlug = query.Category.Trim().ToLower();
            q = q.Where(p => p.Category.Slug.ToLower() == catSlug);
        }

        if (!string.IsNullOrWhiteSpace(query.Packaging))
        {
            var pkg = query.Packaging.Trim().ToLower();
            q = q.Where(p => p.Variants.Any(v => v.IsActive && v.PackagingType.Name.ToLower() == pkg));
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLower();
            q = q.Where(p =>
                p.Name.ToLower().Contains(term) ||
                (p.ShortDescription != null && p.ShortDescription.ToLower().Contains(term)) ||
                (p.Ingredients != null && p.Ingredients.ToLower().Contains(term)));
        }

        if (query.Featured == true)
        {
            q = q.Where(p => p.IsFeatured);
        }

        if (query.InStock == true)
        {
            q = q.Where(p => p.Variants.Any(v => v.IsActive && v.Inventory != null && v.Inventory.StockQuantity > 0));
        }

        if (query.MinPrice.HasValue)
        {
            q = q.Where(p => p.Variants.Any(v => v.IsActive && (v.DiscountedPrice ?? v.Price) >= query.MinPrice.Value));
        }

        if (query.MaxPrice.HasValue)
        {
            q = q.Where(p => p.Variants.Any(v => v.IsActive && (v.DiscountedPrice ?? v.Price) <= query.MaxPrice.Value));
        }

        q = (query.Sort ?? "newest").ToLower() switch
        {
            "price_asc" => q.OrderBy(p => p.Variants.Where(v => v.IsActive && v.Price != null).Min(v => v.DiscountedPrice ?? v.Price) ?? decimal.MaxValue),
            "price_desc" => q.OrderByDescending(p => p.Variants.Where(v => v.IsActive && v.Price != null).Min(v => v.DiscountedPrice ?? v.Price) ?? 0m),
            "featured" => q.OrderByDescending(p => p.IsFeatured).ThenByDescending(p => p.CreatedAt),
            _ => q.OrderByDescending(p => p.CreatedAt)
        };

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 50);
        var totalCount = await q.CountAsync(ct);
        var items = await q.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
        return Ok(new PagedResult<ProductDto>(items.Select(p => p.ToDto()).ToList(), totalCount, page, pageSize, totalPages));
    }

    [HttpGet("products/{slug}")]
    public async Task<ActionResult<ProductDto>> GetProductBySlug(string slug, CancellationToken ct)
    {
        var product = await _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Variants).ThenInclude(v => v.PackagingType)
            .Include(p => p.Variants).ThenInclude(v => v.Inventory)
            .Include(p => p.Reviews)
            .FirstOrDefaultAsync(p => p.Slug == slug && p.IsActive, ct);

        if (product == null) return NotFound(new { error = "Product not found." });
        return Ok(product.ToDto());
    }

    [HttpGet("products/{slug}/related")]
    public async Task<ActionResult<List<ProductDto>>> GetRelatedProducts(string slug, [FromQuery] int count = 4, CancellationToken ct = default)
    {
        var current = await _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Slug == slug && p.IsActive, ct);
        if (current == null) return Ok(new List<ProductDto>());

        var take = Math.Clamp(count, 1, 12);
        var related = await _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Variants).ThenInclude(v => v.PackagingType)
            .Include(p => p.Variants).ThenInclude(v => v.Inventory)
            .Include(p => p.Reviews)
            .Where(p => p.IsActive && p.Id != current.Id)
            .OrderByDescending(p => p.CategoryId == current.CategoryId)
            .ThenByDescending(p => p.IsFeatured)
            .ThenByDescending(p => p.CreatedAt)
            .Take(take)
            .ToListAsync(ct);

        return Ok(related.Select(p => p.ToDto()).ToList());
    }

    [HttpGet("products/{slug}/suggestions")]
    public async Task<ActionResult<List<ProductDto>>> GetSuggestedProducts(
        string slug,
        [FromQuery] int count = 4,
        [FromQuery] string? excludeIds = null,
        CancellationToken ct = default)
    {
        var current = await _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Slug == slug && p.IsActive, ct);
        if (current == null) return Ok(new List<ProductDto>());

        var take = Math.Clamp(count, 1, 12);
        var excluded = new HashSet<Guid> { current.Id };
        if (!string.IsNullOrWhiteSpace(excludeIds))
        {
            foreach (var part in excludeIds.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                if (Guid.TryParse(part, out var parsed)) excluded.Add(parsed);
            }
        }

        var suggestions = await _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Variants).ThenInclude(v => v.PackagingType)
            .Include(p => p.Variants).ThenInclude(v => v.Inventory)
            .Include(p => p.Reviews)
            .Where(p => p.IsActive && !excluded.Contains(p.Id))
            .OrderByDescending(p => p.IsFeatured)
            .ThenByDescending(p => p.CategoryId != current.CategoryId)
            .ThenByDescending(p => p.CreatedAt)
            .Take(take)
            .ToListAsync(ct);

        if (suggestions.Count < take)
        {
            var already = suggestions.Select(s => s.Id).Append(current.Id).ToHashSet();
            var backfill = await _db.Products
                .AsNoTracking()
                .Include(p => p.Category)
                .Include(p => p.Images)
                .Include(p => p.Variants).ThenInclude(v => v.PackagingType)
                .Include(p => p.Variants).ThenInclude(v => v.Inventory)
                .Include(p => p.Reviews)
                .Where(p => p.IsActive && !already.Contains(p.Id))
                .OrderByDescending(p => p.IsFeatured)
                .ThenByDescending(p => p.CreatedAt)
                .Take(take - suggestions.Count)
                .ToListAsync(ct);
            suggestions.AddRange(backfill);
        }

        return Ok(suggestions.Select(p => p.ToDto()).ToList());
    }

    [HttpGet("products/{productId:guid}/reviews")]
    public async Task<ActionResult<List<ReviewDto>>> GetReviews(Guid productId, CancellationToken ct)
    {
        var reviews = await _db.Reviews
            .AsNoTracking()
            .Where(r => r.ProductId == productId && r.IsApproved)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReviewDto(r.Id, r.ProductId, r.AuthorName, r.Rating, r.Title, r.Comment, r.IsVerifiedPurchase, r.IsApproved, r.CreatedAt))
            .ToListAsync(ct);

        return Ok(reviews);
    }

    [HttpPost("products/{productId:guid}/reviews")]
    public async Task<ActionResult<ReviewDto>> CreateReview(Guid productId, [FromBody] CreateReviewRequest req, CancellationToken ct)
    {
        if (req.Rating < 1 || req.Rating > 5)
            return BadRequest(new { error = "Rating must be between 1 and 5." });

        var exists = await _db.Products.AnyAsync(p => p.Id == productId && p.IsActive, ct);
        if (!exists) return NotFound(new { error = "Product not found." });

        var userId = GetCurrentUserId();
        var isVerified = false;
        if (userId.HasValue)
        {
            isVerified = await _db.Orders.AnyAsync(o =>
                o.UserId == userId.Value &&
                o.PaymentStatus == PaymentStatus.Paid &&
                o.Items.Any(i => i.ProductId == productId), ct);
        }

        var review = new Review
        {
            ProductId = productId,
            UserId = userId,
            AuthorName = req.AuthorName.Trim(),
            Rating = req.Rating,
            Title = req.Title?.Trim(),
            Comment = req.Comment.Trim(),
            IsVerifiedPurchase = isVerified,
            IsApproved = false // Requires admin moderation
        };

        _db.Reviews.Add(review);
        await _db.SaveChangesAsync(ct);

        return Ok(new ReviewDto(review.Id, review.ProductId, review.AuthorName, review.Rating, review.Title, review.Comment, review.IsVerifiedPurchase, review.IsApproved, review.CreatedAt));
    }
}
