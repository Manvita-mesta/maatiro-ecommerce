using System.Text;
using System.Threading.RateLimiting;
using Maatiro.Api.Configurations;
using Maatiro.Api.Data;
using Maatiro.Api.Entities;
using Maatiro.Api.Middleware;
using Maatiro.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// Load local .env file if present (never overwrites existing OS environment variables)
void LoadDotEnvFile()
{
    var candidates = new[]
    {
        Path.Combine(Directory.GetCurrentDirectory(), ".env"),
        Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", ".env")),
        Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".env"))
    };

    var envPath = candidates.FirstOrDefault(File.Exists);
    if (envPath == null) return;

    foreach (var rawLine in File.ReadAllLines(envPath))
    {
        var line = rawLine.Trim();
        if (string.IsNullOrEmpty(line) || line.StartsWith('#')) continue;
        var eqIdx = line.IndexOf('=');
        if (eqIdx <= 0) continue;

        var key = line[..eqIdx].Trim();
        var value = line[(eqIdx + 1)..].Trim();
        if ((value.StartsWith('"') && value.EndsWith('"')) || (value.StartsWith('\'') && value.EndsWith('\'')))
        {
            value = value[1..^1];
        }

        if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)) && !string.IsNullOrEmpty(value))
        {
            Environment.SetEnvironmentVariable(key, value);
        }
    }
}

LoadDotEnvFile();

// Load environment variable overrides
string? ResolveConnectionString()
{
    var envUrl = Environment.GetEnvironmentVariable("DATABASE_URL");
    if (!string.IsNullOrWhiteSpace(envUrl))
    {
        if (envUrl.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) ||
            envUrl.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            var uri = new Uri(envUrl);
            var userInfo = uri.UserInfo.Split(':', 2);
            var user = Uri.UnescapeDataString(userInfo[0]);
            var pass = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty;
            var db = uri.AbsolutePath.TrimStart('/');
            var port = uri.Port > 0 ? uri.Port : 5432;
            var sslMode = "Require";
            var channelBinding = string.Empty;

            if (!string.IsNullOrWhiteSpace(uri.Query))
            {
                foreach (var pair in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
                {
                    var kv = pair.Split('=', 2);
                    if (kv.Length != 2) continue;
                    var qKey = kv[0].Trim().ToLowerInvariant();
                    var qVal = Uri.UnescapeDataString(kv[1].Trim());
                    if (qKey == "sslmode" && qVal.Equals("require", StringComparison.OrdinalIgnoreCase))
                        sslMode = "Require";
                    else if (qKey == "channel_binding" && qVal.Equals("require", StringComparison.OrdinalIgnoreCase))
                        channelBinding = ";Channel Binding=Require";
                }
            }

            return $"Host={uri.Host};Port={port};Database={db};Username={user};Password={pass};SSL Mode={sslMode}{channelBinding}";
        }
        return envUrl;
    }
    return builder.Configuration.GetConnectionString("DefaultConnection");
}

var connectionString = ResolveConnectionString()
    ?? throw new InvalidOperationException("PostgreSQL connection string is missing. Set DATABASE_URL or ConnectionStrings:DefaultConnection.");

builder.Services.Configure<JwtSettings>(opts =>
{
    builder.Configuration.GetSection("Jwt").Bind(opts);
    var envSecret = Environment.GetEnvironmentVariable("JWT_SECRET");
    if (!string.IsNullOrWhiteSpace(envSecret)) opts.Secret = envSecret;
});

builder.Services.Configure<RazorpaySettings>(opts =>
{
    builder.Configuration.GetSection("Razorpay").Bind(opts);
    var keyId = Environment.GetEnvironmentVariable("RAZORPAY_KEY_ID");
    var keySecret = Environment.GetEnvironmentVariable("RAZORPAY_KEY_SECRET");
    var webhookSecret = Environment.GetEnvironmentVariable("RAZORPAY_WEBHOOK_SECRET");
    if (!string.IsNullOrWhiteSpace(keyId)) opts.KeyId = keyId;
    if (!string.IsNullOrWhiteSpace(keySecret)) opts.KeySecret = keySecret;
    if (!string.IsNullOrWhiteSpace(webhookSecret)) opts.WebhookSecret = webhookSecret;
});

builder.Services.Configure<WhatsAppSettings>(opts =>
{
    builder.Configuration.GetSection("WhatsApp").Bind(opts);
    opts.BusinessPhoneNumber = Environment.GetEnvironmentVariable("WHATSAPP_BUSINESS_PHONE") ?? opts.BusinessPhoneNumber;
    opts.CloudApiToken = Environment.GetEnvironmentVariable("WHATSAPP_CLOUD_ACCESS_TOKEN") ?? opts.CloudApiToken;
    opts.PhoneNumberId = Environment.GetEnvironmentVariable("WHATSAPP_PHONE_NUMBER_ID") ?? opts.PhoneNumberId;
});

builder.Services.Configure<EmailSettings>(opts =>
{
    builder.Configuration.GetSection("Email").Bind(opts);
    opts.SmtpHost = Environment.GetEnvironmentVariable("SMTP_HOST") ?? opts.SmtpHost;
    opts.SmtpUser = Environment.GetEnvironmentVariable("SMTP_USER") ?? opts.SmtpUser;
    opts.SmtpPassword = Environment.GetEnvironmentVariable("SMTP_PASSWORD") ?? opts.SmtpPassword;
    opts.FromEmail = Environment.GetEnvironmentVariable("SMTP_FROM_EMAIL") ?? opts.FromEmail;
});

builder.Services.AddDbContext<MaatiroDbContext>(options =>
    options.UseNpgsql(connectionString));

builder.Services.AddIdentity<AppUser, IdentityRole<Guid>>(options =>
{
    options.Password.RequireDigit = true;
    options.Password.RequiredLength = 8;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = true;
    options.Password.RequireLowercase = true;
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<MaatiroDbContext>()
.AddDefaultTokenProviders();

var jwtSecret = Environment.GetEnvironmentVariable("JWT_SECRET") ?? builder.Configuration["Jwt:Secret"];
if (string.IsNullOrWhiteSpace(jwtSecret) || jwtSecret.Length < 32)
{
    throw new InvalidOperationException("JWT_SECRET (min 32 chars) must be configured via environment variables or appsettings.");
}

var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "MaatiroApi";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "MaatiroStorefront";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret))
    };
});

builder.Services.AddAuthorization();

var rawFrontendOrigin = Environment.GetEnvironmentVariable("FRONTEND_URL");
if (string.IsNullOrWhiteSpace(rawFrontendOrigin))
{
    rawFrontendOrigin = builder.Configuration["FrontendUrl"];
}
if (string.IsNullOrWhiteSpace(rawFrontendOrigin))
{
    rawFrontendOrigin = "http://localhost:3000";
}

var allowedCorsOrigins = rawFrontendOrigin
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
    .Select(o => o.TrimEnd('/'))
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("StorefrontCors", policy =>
    {
        policy.WithOrigins(allowedCorsOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("api", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 120;
        opt.QueueLimit = 10;
    });
});

builder.Services.AddHttpClient();
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IWhatsAppService, WhatsAppService>();
builder.Services.AddScoped<IRazorpayService, RazorpayService>();
builder.Services.AddScoped<ICartService, CartService>();
builder.Services.AddScoped<IWishlistService, WishlistService>();
builder.Services.AddScoped<IOrderService, OrderService>();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "MAATIRO – Pure by Nature API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter JWT Bearer token"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

app.UseMiddleware<GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseStaticFiles();
app.UseCors("StorefrontCors");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers().RequireRateLimiting("api");

await DbSeeder.SeedAsync(app.Services, app.Configuration);

app.Run();
