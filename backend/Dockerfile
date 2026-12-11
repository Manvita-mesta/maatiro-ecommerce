# syntax=docker/dockerfile:1

# Stage 1: Restore, build, and publish with the official .NET 8 SDK
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy project file first for Docker layer caching of NuGet restore
COPY Maatiro.Api/Maatiro.Api.csproj Maatiro.Api/
RUN dotnet restore Maatiro.Api/Maatiro.Api.csproj

# Copy backend application source (secrets and build artifacts are excluded via .dockerignore)
COPY Maatiro.Api/ Maatiro.Api/

RUN dotnet build Maatiro.Api/Maatiro.Api.csproj -c Release --no-restore && \
    dotnet publish Maatiro.Api/Maatiro.Api.csproj -c Release --no-build -o /app/publish /p:UseAppHost=false

# Stage 2: Minimal ASP.NET Core 8 runtime image
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app

ENV ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_EnableDiagnostics=0

# Ensure wwwroot exists for StaticFileMiddleware and optional persistent disk mount at /app/wwwroot/uploads
RUN mkdir -p /app/wwwroot

COPY --from=build /app/publish .

EXPOSE 10000

# Listen on 0.0.0.0 using Render's PORT env var, defaulting to 10000
ENTRYPOINT ["sh", "-c", "exec dotnet Maatiro.Api.dll --urls http://0.0.0.0:${PORT:-10000}"]
