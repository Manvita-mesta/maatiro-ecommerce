using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Maatiro.Api.Data;

public class MaatiroDbContextFactory : IDesignTimeDbContextFactory<MaatiroDbContext>
{
    public MaatiroDbContext CreateDbContext(string[] args)
    {
        LoadDotEnv();
        var connStr = ResolveConnectionString(Environment.GetEnvironmentVariable("DATABASE_URL"));

        var optionsBuilder = new DbContextOptionsBuilder<MaatiroDbContext>();
        optionsBuilder.UseNpgsql(connStr);
        return new MaatiroDbContext(optionsBuilder.Options);
    }

    private static void LoadDotEnv()
    {
        var candidates = new[]
        {
            Path.Combine(Directory.GetCurrentDirectory(), ".env"),
            Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", ".env"))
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
            var val = line[(eqIdx + 1)..].Trim();
            if ((val.StartsWith('"') && val.EndsWith('"')) || (val.StartsWith('\'') && val.EndsWith('\'')))
                val = val[1..^1];
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)) && !string.IsNullOrEmpty(val))
                Environment.SetEnvironmentVariable(key, val);
        }
    }

    private static string ResolveConnectionString(string? envUrl)
    {
        if (string.IsNullOrWhiteSpace(envUrl))
            return "Host=localhost;Database=maatiro;Username=postgres;Password=postgres";

        if (envUrl.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) ||
            envUrl.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            var uri = new Uri(envUrl);
            var userInfo = uri.UserInfo.Split(':', 2);
            var user = Uri.UnescapeDataString(userInfo[0]);
            var pass = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty;
            var db = uri.AbsolutePath.TrimStart('/');
            var port = uri.Port > 0 ? uri.Port : 5432;
            var channelBinding = uri.Query.Contains("channel_binding=require", StringComparison.OrdinalIgnoreCase)
                ? ";Channel Binding=Require"
                : string.Empty;
            return $"Host={uri.Host};Port={port};Database={db};Username={user};Password={pass};SSL Mode=Require{channelBinding}";
        }

        return envUrl;
    }
}
