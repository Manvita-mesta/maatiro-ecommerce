# MAATIRO – Pure by Nature | Full-Stack E-Commerce Platform

Production-oriented full-stack e-commerce platform built for **MAATIRO – Pure by Nature** (`@maatiro.official`, Kankroli / Rajsamand, Rajasthan).

## Architecture Overview

- **Frontend (`frontend/`)**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React icons.
- **Backend (`backend/Maatiro.Api/`)**: C# ASP.NET Core 8 Web API, Entity Framework Core 8, ASP.NET Core Identity, JWT Bearer authentication, Razorpay Orders & HMAC-SHA256 signature/webhook verification, WhatsApp Business Cloud API integration, SMTP email notifications.
- **Database**: PostgreSQL (Neon cloud PostgreSQL via `Npgsql.EntityFrameworkCore.PostgreSQL`).
- **Product & Brand Assets (`frontend/public/images/`)**: Extracted and cleanly cropped directly from the client's 23-page reference PDF.

## Configuration & Credentials Required

Never commit secrets to Git. Copy the example environment files and supply your own credentials:

### 1. Backend (`backend/.env.example`)
Set the following environment variables before running the ASP.NET Core API:

- `DATABASE_URL`: Neon PostgreSQL connection string (`postgresql://USER:PASSWORD@HOST.neon.tech/maatiro?sslmode=require`)
- `JWT_SECRET`: Cryptographically random string (minimum 32 characters)
- `FRONTEND_URL`: Storefront origin for CORS (default `http://localhost:3000`)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD`: Initial Admin account created automatically on first startup
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`: Razorpay live/test credentials for UPI, cards, and webhook verification
- `WHATSAPP_BUSINESS_PHONE`: Official WhatsApp Business number (configurable in Admin Dashboard as well)
- `WHATSAPP_CLOUD_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`: Optional Meta WhatsApp Business Cloud API credentials for automated order notifications
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`: Optional SMTP credentials for order confirmation & password reset emails

### 2. Frontend (`frontend/.env.example`)
Copy `frontend/.env.example` to `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5080
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## Running Locally

### Backend (ASP.NET Core 8 Web API)
Requires **.NET 8 SDK** and a **Neon PostgreSQL** database:

```bash
cd backend/Maatiro.Api
dotnet restore
# Optional EF Core CLI migration:
# dotnet ef migrations add InitialCreate
# dotnet ef database update
dotnet run
```

On startup, `DbSeeder` initializes roles (`Admin`, `Customer`), packaging types (`Packet`, `Box`, `Jar`, `Bottle`, `Container`, `Other`), all 5 categories, and all 14 authentic MAATIRO products from the client's PDF.

> **Important:** Unconfirmed product prices, weights, stock quantities, phone number, email, and WhatsApp number are intentionally left blank/unpriced until configured in the **Admin Dashboard (`/admin`)**.

### Frontend (Next.js App Router)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Key Routes

- `/` — Editorial Homepage (Hero, Categories, Featured Products, Brand Story, Promotional Banner, Instagram `@maatiro.official`, Newsletter)
- `/shop` — Full catalogue with category, packaging type, price range, availability, search, and sorting
- `/products/[slug]` — Dynamic product page with gallery, packaging/pack-size variant switching, WhatsApp enquiry, reviews, and related items
- `/cart` & `/wishlist` — Persistent guest & authenticated shopping bag and wishlist
- `/checkout` & `/orders/[id]` — Address selection, coupon application, Razorpay UPI/Card checkout, printable invoice, WhatsApp order enquiry
- `/account` & `/track-order` — Customer dashboard, profile, saved addresses, order history, and tracking
- `/admin` — Role-protected Admin Dashboard (Products, Packaging & Variants, Inventory, Orders, Customers, Coupons, Reviews, Messages, Store & Shipping Settings)
