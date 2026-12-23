using Maatiro.Api.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Maatiro.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services, IConfiguration config)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MaatiroDbContext>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        await db.Database.MigrateAsync();

        // 1. Seed Roles
        foreach (var roleName in new[] { "Admin", "Customer" })
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                await roleManager.CreateAsync(new IdentityRole<Guid>(roleName));
            }
        }

        // 2. Seed Admin User if configured via env / appsettings
        var cfgEmail = config["SeedAdmin:Email"];
        var cfgPassword = config["SeedAdmin:Password"];
        var adminEmail = !string.IsNullOrWhiteSpace(cfgEmail) ? cfgEmail : Environment.GetEnvironmentVariable("ADMIN_EMAIL");
        var adminPassword = !string.IsNullOrWhiteSpace(cfgPassword) ? cfgPassword : Environment.GetEnvironmentVariable("ADMIN_PASSWORD");
        if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
        {
            var existingAdmin = await userManager.FindByEmailAsync(adminEmail);
            if (existingAdmin == null)
            {
                var admin = new AppUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    FullName = "MAATIRO Administrator",
                    EmailConfirmed = true,
                    IsActive = true
                };
                var result = await userManager.CreateAsync(admin, adminPassword);
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(admin, "Admin");
                }
            }
        }

        // 3. Seed StoreSettings & ShippingSettings
        if (!await db.StoreSettings.AnyAsync())
        {
            db.StoreSettings.Add(new StoreSettings
            {
                BrandName = "MAATIRO",
                Tagline = "PURE BY NATURE",
                AnnouncementText = "Rooted in Nature. Crafted with Care.",
                HeroHeading = "Nature's Goodness, Crafted for You.",
                HeroSubheading = "Discover the beauty of nature through thoughtfully crafted herbal soaps and natural products.",
                HeroImageUrl = "/images/brand/brand-book.jpg",
                PromotionalBannerTitle = "Handmade Herbal Soap Collection",
                PromotionalBannerSubtitle = "Thoughtfully crafted botanical soaps inspired by time-honoured natural ingredients.",
                PromotionalBannerImageUrl = "/images/banners/ubtan-promo.jpg",
                BrandStoryHeading = "Rooted in Nature, Made with Care.",
                BrandStoryContent = "A celebration of simple ingredients, thoughtful craft and everyday rituals.",
                BusinessAddress = "3W43+7G3, Nai Abadi, Rakesh Jain Colony, Kankroli, Rajsamand, Rajasthan 313324, India",
                BusinessHours = "Open 24 hours",
                ContactEmail = Environment.GetEnvironmentVariable("STORE_CONTACT_EMAIL") ?? "",
                ContactPhone = Environment.GetEnvironmentVariable("STORE_CONTACT_PHONE") ?? "",
                WhatsAppNumber = Environment.GetEnvironmentVariable("WHATSAPP_BUSINESS_PHONE") ?? "",
                InstagramHandle = "@maatiro.official",
                InstagramUrl = "https://www.instagram.com/maatiro.official/",
                GoogleMapsEmbedUrl = "https://maps.google.com/maps?q=Nai%20Abadi,%20Rakesh%20Jain%20Colony,%20Kankroli,%20Rajsamand,%20Rajasthan%20313324&t=&z=15&ie=UTF8&iwloc=&output=embed",
                IsWhatsAppCloudEnabled = !string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("WHATSAPP_CLOUD_ACCESS_TOKEN"))
            });
            await db.SaveChangesAsync();
        }

        if (!await db.ShippingSettings.AnyAsync())
        {
            db.ShippingSettings.Add(new ShippingSettings
            {
                FlatRate = 0m,
                FreeShippingThreshold = 0m,
                IsFreeShippingEnabled = false,
                EstimatedDeliveryDays = "Configure in Admin"
            });
            await db.SaveChangesAsync();
        }

        // 4. Seed Packaging Types
        var packagingNames = new[]
        {
            ("Packet", "Individual protective herbal soap packet or multipack bundle", "package"),
            ("Box", "Crafted paperboard box packaging", "box"),
            ("Jar", "Sealed glass jar container", "jar"),
            ("Bottle", "Sealed glass bottle with gold screw cap", "bottle"),
            ("Container", "Protective natural product container", "container"),
            ("Other", "Custom MAATIRO packaging", "layers")
        };

        var packagingMap = new Dictionary<string, PackagingType>(StringComparer.OrdinalIgnoreCase);
        foreach (var (name, desc, icon) in packagingNames)
        {
            var pt = await db.PackagingTypes.FirstOrDefaultAsync(x => x.Name == name);
            if (pt == null)
            {
                pt = new PackagingType { Name = name, Description = desc, IconKey = icon, IsActive = true };
                db.PackagingTypes.Add(pt);
                await db.SaveChangesAsync();
            }
            packagingMap[name] = pt;
        }

        // 5. Seed Categories
        var categorySeeds = new[]
        {
            ("Handmade Herbal Soaps", "handmade-herbal-soaps", "Botanical handmade soaps including Lemon, Orange, Honey Almond, Neem Tulsi, Walnut Scrub, Detox Charcoal, D-Tan, Ubtan, Red Wine, and Neem & Aloe Vera.", "/images/products/neem-aloe-vera-soap.jpg", 1),
            ("Natural Honey", "natural-honey", "Pure Wild Honey harvested and packed in glass jars.", "/images/products/wild-honey-jar.jpg", 2),
            ("Traditional Natural Products", "traditional-natural-products", "Traditional Chetri Rose Gulkand crafted in Kumbhalgarh, Rajasthan.", "/images/products/gulkand-chetri-rose.jpg", 3),
            ("Natural Beverages", "natural-beverages", "Refreshing Rose Sharbat made from Chetri Rose in glass bottles.", "/images/products/rose-sharbat-sunset.jpg", 4),
            ("Herbal Extracts", "herbal-extracts", "Traditional Jamun Ark distilled from Jamun seeds in Kumbhalgarh, Rajasthan.", "/images/products/jamun-ark.jpg", 5)
        };

        var categoryMap = new Dictionary<string, Category>();
        foreach (var (name, slug, desc, img, order) in categorySeeds)
        {
            var cat = await db.Categories.FirstOrDefaultAsync(c => c.Slug == slug);
            if (cat == null)
            {
                cat = new Category
                {
                    Name = name,
                    Slug = slug,
                    Description = desc,
                    ImageUrl = img,
                    DisplayOrder = order,
                    IsActive = true
                };
                db.Categories.Add(cat);
                await db.SaveChangesAsync();
            }
            categoryMap[slug] = cat;
        }

        // 6. Seed 14 Authentic Products from Client PDF (prices & unconfirmed details left configurable by Admin)
        if (await db.Products.AnyAsync()) return;

        void AddSoap(
            string name,
            string slug,
            string imageUrl,
            string packagingTypeName,
            string skuPrefix,
            bool isFeatured,
            string? shortDesc = null,
            string? ingredients = null,
            string? weightLabel = null,
            string? extraImage = null)
        {
            var product = new Product
            {
                CategoryId = categoryMap["handmade-herbal-soaps"].Id,
                Name = name,
                Slug = slug,
                ShortDescription = shortDesc ?? "MAATIRO handmade herbal soap. Configure detailed description, weight, and pricing in Admin.",
                Description = shortDesc ?? "MAATIRO handmade herbal soap crafted with natural botanical inspiration. Full product story and specifications can be updated by the administrator.",
                Ingredients = ingredients,
                UsageInstructions = null,
                AdditionalInfo = weightLabel != null ? $"Packaging reference weight: {weightLabel}. Multipack options are suggested variants configurable in Admin." : "Multipack options are suggested variants; administrator configures confirmed selling quantities and prices before publishing.",
                IsFeatured = isFeatured,
                IsActive = true
            };

            product.Images.Add(new ProductImage
            {
                ImageUrl = imageUrl,
                AltText = $"MAATIRO {name}",
                ImageType = "Product",
                DisplayOrder = 1,
                IsPrimary = true
            });

            if (!string.IsNullOrEmpty(extraImage))
            {
                product.Images.Add(new ProductImage
                {
                    ImageUrl = extraImage,
                    AltText = $"MAATIRO {name} Collection",
                    ImageType = "Gallery",
                    DisplayOrder = 2,
                    IsPrimary = false
                });
            }

            var packConfigs = new[]
            {
                ("Single Soap Pack", "1 Soap Bar", 1, true, packagingTypeName),
                ("Pack of 2 (Suggested)", "2 Soap Bars", 2, false, "Packet"),
                ("Pack of 3 (Suggested)", "3 Soap Bars", 3, false, "Packet"),
                ("Pack of 5 (Suggested)", "5 Soap Bars", 5, false, "Box")
            };

            foreach (var (vName, packLabel, units, isDef, ptName) in packConfigs)
            {
                var variant = new ProductVariant
                {
                    PackagingTypeId = packagingMap[ptName].Id,
                    VariantName = vName,
                    PackSizeLabel = packLabel,
                    WeightOrVolume = weightLabel,
                    UnitsPerPack = units,
                    NumberOfItems = units,
                    Price = null, // Configurable in Admin
                    DiscountedPrice = null,
                    Sku = $"MAA-{skuPrefix}-P{units}",
                    PackagingImageUrl = imageUrl,
                    IsDefault = isDef,
                    IsActive = true,
                    Inventory = new Inventory
                    {
                        StockQuantity = 0,
                        ReservedQuantity = 0,
                        LowStockThreshold = 5
                    }
                };
                product.Variants.Add(variant);
            }

            db.Products.Add(product);
        }

        // 10 Handmade Herbal Soaps
        AddSoap("Lemon Soap", "lemon-soap", "/images/products/lemon-soap.jpg", "Packet", "LEM", true,
            "MAATIRO Pure by Nature Lemon homemade soap.");
        AddSoap("Orange Soap", "orange-soap", "/images/products/orange-soap.jpg", "Packet", "ORG", false,
            "MAATIRO Pure by Nature Orange homemade soap.");
        AddSoap("Honey Almond Soap", "honey-almond-soap", "/images/products/honey-almond-soap.jpg", "Packet", "HNA", true,
            "MAATIRO Pure by Nature Honey Almond homemade soap.");
        AddSoap("Neem Tulsi Soap", "neem-tulsi-soap", "/images/products/neem-tulsi-soap.jpg", "Packet", "NMT", false,
            "MAATIRO Neem Tulsi homemade herbal soap.");
        AddSoap("Walnut Scrub Soap", "walnut-scrub-soap", "/images/products/walnut-scrub-soap.jpg", "Packet", "WLN", false,
            "MAATIRO Pure by Nature Walnut Scrub homemade soap.");
        AddSoap("Detox Charcoal Soap", "detox-charcoal-soap", "/images/products/detox-charcoal-soap.jpg", "Box", "CHR", true,
            "MAATIRO Detox Charcoal Herbal Soap — Deep Cleansing, Oil Control & Fresh Skin.",
            "Activated Charcoal, Tea Tree, Neem, Aloe Vera, Coconut Oil");
        AddSoap("D-Tan Herbal Soap", "d-tan-herbal-soap", "/images/products/dtan-herbal-soap.jpg", "Box", "DTN", true,
            "MAATIRO D-Tan Herbal Soap — Gentle Cleansing, Tan Removal & Glowing Skin.",
            "Saffron, Turmeric, Sandalwood, Aloe Vera, Milk");
        AddSoap("Ubtan Soap", "ubtan-soap", "/images/products/ubtan-soap.jpg", "Box", "UBT", true,
            "MAATIRO Ubtan Soap — Natural Glow, Every Day. Cleanse, Brighten, Nourish.",
            "Turmeric, Sandalwood, Saffron", "100g");
        AddSoap("Red Wine Soap", "red-wine-soap", "/images/products/red-wine-soap.jpg", "Packet", "RDW", false,
            "MAATIRO Red Wine homemade soap.");
        AddSoap("Neem and Aloe Vera Soap", "neem-and-aloe-vera-soap", "/images/products/neem-aloe-vera-soap.jpg", "Packet", "NMA", true,
            "MAATIRO Neem & Aloe Vera botanical soap bar.");

        // Wild Honey (Jar)
        var wildHoney = new Product
        {
            CategoryId = categoryMap["natural-honey"].Id,
            Name = "Wild Honey",
            Slug = "wild-honey",
            ShortDescription = "MAATIRO Pure by Nature Wild Honey presented in a sealed glass jar.",
            Description = "MAATIRO Pure by Nature Wild Honey. Available in glass jar packaging with configurable net weight and pricing in Admin.",
            AdditionalInfo = "Presented in glass jar packaging. Net weight and pricing configurable by Admin.",
            IsFeatured = true,
            IsActive = true
        };
        wildHoney.Images.Add(new ProductImage { ImageUrl = "/images/products/wild-honey-jar.jpg", AltText = "MAATIRO Wild Honey Glass Jar", ImageType = "Product", DisplayOrder = 1, IsPrimary = true });
        wildHoney.Images.Add(new ProductImage { ImageUrl = "/images/products/wild-honey-artisan.jpg", AltText = "MAATIRO Wild Honey Artisan Harvest", ImageType = "Gallery", DisplayOrder = 2, IsPrimary = false });
        wildHoney.Variants.Add(new ProductVariant
        {
            PackagingTypeId = packagingMap["Jar"].Id,
            VariantName = "Glass Jar (Configurable Weight)",
            PackSizeLabel = "1 Glass Jar",
            WeightOrVolume = null,
            UnitsPerPack = 1,
            NumberOfItems = 1,
            Price = null,
            Sku = "MAA-WHN-JAR1",
            PackagingImageUrl = "/images/products/wild-honey-jar.jpg",
            IsDefault = true,
            IsActive = true,
            Inventory = new Inventory { StockQuantity = 0, LowStockThreshold = 5 }
        });
        db.Products.Add(wildHoney);

        // Gulkand (Chetri Rose) (Jar)
        var gulkand = new Product
        {
            CategoryId = categoryMap["traditional-natural-products"].Id,
            Name = "Gulkand (Chetri Rose)",
            Slug = "gulkand-chetri-rose",
            ShortDescription = "Natural, Fragrant, Traditional Gulkand made from Chetri Rose — Kumbhalgarh, Rajasthan.",
            Description = "MAATIRO Gulkand made from Chetri Rose. Traditional preparation from Kumbhalgarh, Rajasthan, presented in glass jar packaging.",
            Ingredients = "Chetri Rose",
            AdditionalInfo = "Kumbhalgarh, Rajasthan. Jar weight and pricing configurable by Admin.",
            IsFeatured = true,
            IsActive = true
        };
        gulkand.Images.Add(new ProductImage { ImageUrl = "/images/products/gulkand-chetri-rose.jpg", AltText = "MAATIRO Gulkand Chetri Rose Jar", ImageType = "Product", DisplayOrder = 1, IsPrimary = true });
        gulkand.Variants.Add(new ProductVariant
        {
            PackagingTypeId = packagingMap["Jar"].Id,
            VariantName = "Glass Jar (Configurable Weight)",
            PackSizeLabel = "1 Glass Jar",
            WeightOrVolume = null,
            UnitsPerPack = 1,
            NumberOfItems = 1,
            Price = null,
            Sku = "MAA-GLK-JAR1",
            PackagingImageUrl = "/images/products/gulkand-chetri-rose.jpg",
            IsDefault = true,
            IsActive = true,
            Inventory = new Inventory { StockQuantity = 0, LowStockThreshold = 5 }
        });
        db.Products.Add(gulkand);

        // Rose Sharbat (Bottle)
        var roseSharbat = new Product
        {
            CategoryId = categoryMap["natural-beverages"].Id,
            Name = "Rose Sharbat",
            Slug = "rose-sharbat",
            ShortDescription = "Natural, Fragrant, Refreshing Rose Sharbat made from Chetri Rose — Kumbhalgarh, Rajasthan.",
            Description = "MAATIRO Rose Sharbat made from Chetri Rose in Kumbhalgarh, Rajasthan, bottled in glass with a gold cap.",
            Ingredients = "Chetri Rose",
            AdditionalInfo = "Kumbhalgarh, Rajasthan. Bottle volume and pricing configurable by Admin.",
            IsFeatured = true,
            IsActive = true
        };
        roseSharbat.Images.Add(new ProductImage { ImageUrl = "/images/products/rose-sharbat-sunset.jpg", AltText = "MAATIRO Rose Sharbat Bottles", ImageType = "Product", DisplayOrder = 1, IsPrimary = true });
        roseSharbat.Images.Add(new ProductImage { ImageUrl = "/images/products/rose-sharbat-collage.jpg", AltText = "MAATIRO Rose Sharbat Collection", ImageType = "Gallery", DisplayOrder = 2, IsPrimary = false });
        roseSharbat.Variants.Add(new ProductVariant
        {
            PackagingTypeId = packagingMap["Bottle"].Id,
            VariantName = "Glass Bottle (Configurable Volume)",
            PackSizeLabel = "1 Glass Bottle",
            WeightOrVolume = null,
            UnitsPerPack = 1,
            NumberOfItems = 1,
            Price = null,
            Sku = "MAA-RSH-BTL1",
            PackagingImageUrl = "/images/products/rose-sharbat-sunset.jpg",
            IsDefault = true,
            IsActive = true,
            Inventory = new Inventory { StockQuantity = 0, LowStockThreshold = 5 }
        });
        db.Products.Add(roseSharbat);

        // Jamun Ark (Bottle)
        var jamunArk = new Product
        {
            CategoryId = categoryMap["herbal-extracts"].Id,
            Name = "Jamun Ark",
            Slug = "jamun-ark",
            ShortDescription = "Wild, Pure, Transparent Jamun Ark distilled from Jamun Seeds — Kumbhalgarh, Rajasthan.",
            Description = "MAATIRO Jamun Ark distilled from Jamun seeds in Kumbhalgarh, Rajasthan, presented in sealed glass bottle packaging.",
            Ingredients = "Distilled from Jamun Seeds",
            AdditionalInfo = "Kumbhalgarh, Rajasthan. Bottle volume and pricing configurable by Admin.",
            IsFeatured = true,
            IsActive = true
        };
        jamunArk.Images.Add(new ProductImage { ImageUrl = "/images/products/jamun-ark.jpg", AltText = "MAATIRO Jamun Ark Bottles", ImageType = "Product", DisplayOrder = 1, IsPrimary = true });
        jamunArk.Variants.Add(new ProductVariant
        {
            PackagingTypeId = packagingMap["Bottle"].Id,
            VariantName = "Glass Bottle (Configurable Volume)",
            PackSizeLabel = "1 Glass Bottle",
            WeightOrVolume = null,
            UnitsPerPack = 1,
            NumberOfItems = 1,
            Price = null,
            Sku = "MAA-JMN-BTL1",
            PackagingImageUrl = "/images/products/jamun-ark.jpg",
            IsDefault = true,
            IsActive = true,
            Inventory = new Inventory { StockQuantity = 0, LowStockThreshold = 5 }
        });
        db.Products.Add(jamunArk);

        await db.SaveChangesAsync();
    }
}
