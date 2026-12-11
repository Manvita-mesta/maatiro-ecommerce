namespace Maatiro.Api.Entities;

public class PackagingType
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty; // Packet, Box, Jar, Bottle, Container, Other
    public string? Description { get; set; }
    public string? IconKey { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();
}
