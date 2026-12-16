# AVIXO — Premium Kidswear E-Commerce Platform (India)

A complete, production-oriented children's fashion e-commerce platform built with **Next.js 16 (App Router, TypeScript)**, **Tailwind CSS v4**, **PostgreSQL**, and **Prisma ORM**. Designed for families across India with **INR (₹)** pricing, GST breakdowns, multi-step checkout, Razorpay & Cash on Delivery, Shiprocket / manual shipping workflows, and an independent **RBAC-secured Admin Dashboard**.

---

## Key Features

### Customer Storefront (Desktop, Tablet, Android & iOS Friendly)
- **Editorial Luxury Design**: Warm ivory (`#F8F5F0`), soft beige (`#E9DFD2`), muted peach (`#E8B9A8`), sage green (`#A9B5A0`), and deep charcoal (`#292929`) palette with `Cormorant Garamond` + `Plus Jakarta Sans`.
- **Android & iOS Mobile Optimization**:
  - Sticky safe-area-aware bottom navigation bar (`Home`, `Shop`, `Search`, `Wishlist`, `Bag`).
  - Touch-friendly `44px+` controls, `100dvh` slide-over drawers, numeric PIN/phone keypads, and PWA `manifest.webmanifest`.
- **Homepage (Admin-Manageable Sections)**: Announcement bar, Hero banner, Shop by Category (Baby, Boys, Girls), Shop by Age (`0–6M` to `13–16Y`), New Arrivals, Best Sellers, Featured Collections, Promotional Offers, Brand Story, Verified Customer Reviews, Instagram Gallery, Newsletter, and Footer.
- **Catalog & Filtering (`/shop`, `/boys`, `/girls`, `/baby`, `/new-arrivals`, `/collections`, `/sale`, `/category/[slug]`, `/search`)**: Live PostgreSQL filtering by department, age group, category, size, colour, price ceiling, fabric, availability, sale, and sorting + pagination.
- **Product Details (`/product/[slug]`)**: Multi-image gallery with zoom, variant-level SKU/stock/pricing, unavailable variant disabling, interactive Size Chart, Indian PIN code delivery checker, Wishlist toggle, Reviews, Related & Recently Viewed products, plus JSON-LD Product & Breadcrumb structured data.
- **Shopping Bag, Wishlist & Multi-step Checkout**: Persistent DB cart & wishlist (guest + merged upon login), coupon validation, 5-step checkout with server-side price/GST calculation and row-locked transactional stock reservation (`SELECT ... FOR UPDATE`).

### Admin Dashboard (`/admin`)
Protected by JWT HTTP-only cookies (`src/proxy.ts` + server-side `requireAdmin`) and 5 RBAC roles (`Super Admin`, `Product Manager`, `Order Manager`, `Inventory Manager`, `Customer Support`):
- **Overview**: Revenue, orders, pending/delivered counts, customers, low-stock alerts, monthly sales bar chart.
- **Catalog & Inventory**: Full variant-matrix product builder, image upload with magic-byte verification, category hierarchy & ordering, stock adjustments, transaction history, CSV export.
- **Orders, Shipments, Payments & Returns**: Status transitions, GST invoice printing, Shiprocket API push or manual AWB tracking, COD verification, return & Razorpay/manual refund workflow.
- **Marketing, Reports & Store Settings**: Coupons, Hero/Promo/Instagram banners, Review moderation, Daily/Weekly/Monthly/Annual reports + CSV exports, customizable Brand Name, Logo, Colours, Announcement Bar, Homepage Section toggles, Shipping/COD/Tax rules, SEO & GA/Meta Pixel IDs.

---

## 1. Prerequisites
- **Node.js** `>= 20.x` (tested on Node `v24.19.0`)
- **PostgreSQL** `>= 15` (local PostgreSQL, Neon, Supabase, RDS, or Prisma's built-in `npx prisma dev`)

---

## 2. Installation & Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL` and generate strong secrets for `AUTH_JWT_SECRET` and `CSRF_SECRET`.

   > **Quick local PostgreSQL via Prisma Dev** (if you don't have PostgreSQL installed locally):
   > ```bash
   > npx prisma dev -n little_and_luxe -P 51214 --shadow-db-port 51215
   > ```
   > Then set `DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"` in `.env`.

3. **Run database migrations & generate Prisma client**:
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Seed sample catalog, categories, roles, coupons & store settings**:
   ```bash
   npm run prisma:seed
   ```
   > **Note on Demo Data**: All seeded products are explicitly marked `(Sample)` (`isDemo: true`) for previewing. No fabricated customer reviews are seeded.

5. **Create your initial Super Admin account** (no default password is ever hardcoded):
   ```bash
   npm run admin:setup
   ```
   Follow the interactive prompts (or set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` in your environment before running).

6. **Start the development server**:
   ```bash
   npm run dev
   ```
   Visit:
   - Storefront: [http://localhost:3000](http://localhost:3000)
   - Admin Console: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)

---

## 3. External Integrations (Credentials Required)

This project never simulates or fakes external gateways. Configure real credentials in `.env` when enabling:

| Integration | Environment Variables | Behaviour When Unconfigured |
| --- | --- | --- |
| **Razorpay (India)** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Server returns `503 PAYMENT_GATEWAY_UNCONFIGURED` for online payments; **Cash on Delivery (COD)** works end-to-end. Webhook endpoint: `POST /api/webhooks/razorpay`. |
| **Shiprocket** | `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION` | Gracefully uses the built-in **Manual Shipping & Tracking** workflow in `/admin/orders/[id]` and `/admin/shipments`. |
| **Email (SMTP)** | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Transactional emails are recorded cleanly in the PostgreSQL `Notification` outbox table until SMTP credentials are supplied. |
| **WhatsApp Business** | `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Architecture hooks in `src/lib/services/notifications.ts` queue `WHATSAPP` notifications for future Meta Cloud API dispatch. |

---

## 4. Testing

Run the automated Vitest test suite (requires a running PostgreSQL instance matching `.env`):
```bash
npm test
```

The suite in `tests/` verifies:
- Password hashing & bcrypt verification
- Sliding-window API rate limiting
- Image upload magic-byte verification
- Server-side INR pricing, GST extraction, and coupon validation
- Transactional row-locked stock reservation (`SELECT ... FOR UPDATE`), oversell conflict rejection (`StockConflictError`), release on payment failure, and deduction on confirmation
- Razorpay payment signature & webhook HMAC-SHA256 verification
- JWT session verification, RBAC role permissions, unauthorized `/api/admin/*` protection (`401`/`403`), and tampered webhook rejection

Also run typecheck, lint, and production build checks:
```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 5. Production Deployment

1. Provision a managed PostgreSQL database (e.g., RDS, Neon, Supabase, Cloud SQL).
2. Set production environment variables (`DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `AUTH_JWT_SECRET`, `CSRF_SECRET`, `RAZORPAY_*`, `SHIPROCKET_*`, `SMTP_*`).
3. Run migrations on deployment:
   ```bash
   npx prisma migrate deploy
   npm run prisma:seed
   npm run admin:setup
   ```
4. Build and start:
   ```bash
   npm run build
   npm run start
   ```
5. Configure Razorpay webhook URL to `https://your-domain.in/api/webhooks/razorpay` for `payment.captured`, `order.paid`, and `payment.failed`.
6. **Database Backups**: Schedule daily `pg_dump` snapshots or managed automated PITR backups on your PostgreSQL provider.
