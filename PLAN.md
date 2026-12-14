# ZeroShop — Next.js + Supabase Implementation Plan

Merch e-commerce storefront and back-office admin console inspired by **Zerotsudios UI**, adapted for modern e-commerce.

- **Design Source:** `design/zeroshop.figcraft` (6 pages: `Cover`, `Foundations`, `Components`, `Desktop`, `Mobile`, `Admin`)
- **Screen Exports:** `design/exports/` (1x PNGs of every storefront & admin screen)
- **Catalog Scope:** Tees, Hoodies, Mousepads, Keychains (USD `$`, generic placeholder merch)

---

## 1. Tech Stack
- **Framework:** Next.js 15 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + ZeroShop design tokens (`src/app/globals.css`)
- **Typography:** `Anton` (Display), `Space Mono` (Telemetry/Prices/Buttons/Badges), `Archivo` (Body) via `next/font/google`
- **Backend & Database:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Payments:** Midtrans Snap (**Sandbox** mode — `https://app.sandbox.midtrans.com`)
- **Icons:** `lucide-react`

### Design System Rules
- **Colors:** Paper `#FFFFFF`, Dim `#F4F1FA`, Ink `#0A090D`, Obsidian `#0A0812`, Violet `#7C3AED`, Deep Purple `#5B1AA0`, Lilac `#C06BF0`, Lavender `#DDD6FE`, Sale `#E11D48`, Success `#16A34A`, Warning `#F59E0B`, Placeholder `#D9D9D9`.
- **Contrast Rule:** Lilac (`#C06BF0`) and Warning (`#F59E0B`) backgrounds **always** use Midnight Ink (`#0A090D`) bold text — never white.
- **Borders & Shadows:** Sharp `2px solid #0A090D` borders with `0px` blur offset shadows (`4px 4px 0 #0A090D`, `6px 6px 0`, `8px 8px 0`).
- **Layout Balance:** Product grids and admin tables stay straight and scannable; tilted cards and washi tape accents are reserved for Hero, Limited Drop promo, and Order Success highlights.

---

## 2. Supabase Schema, RLS & Seed (`supabase/`)

### Tables (`supabase/migrations/001_init.sql`)
1. **`drops`** — `id`, `slug`, `name`, `status` (`draft | scheduled | live | paused | ended`), `starts_at`, `ends_at`, `total_units`, `sold_units`, `created_at`
2. **`products`** — `id`, `slug`, `sku`, `name`, `category` (`tees | hoodies | mousepads | keychains`), `description`, `price_cents`, `compare_at_cents`, `status` (`active | draft | archived`), `badge` (`new | sale | low_stock | sold_out | limited | null`), `featured`, `drop_id`, `tags`, `image_urls`, `created_at`
3. **`product_variants`** — `id`, `product_id`, `sku`, `color_name`, `color_hex`, `size`, `variant_label`, `stock_on_hand`, `stock_reserved`
4. **`promos`** — `id`, `code`, `description`, `discount_type` (`percent | fixed | free_shipping`), `discount_value`, `min_order_cents`, `max_uses`, `uses_count`, `vip_only`, `status` (`active | scheduled | expired`), `expires_at`
5. **`orders`** — `id`, `order_code` (`#ZS-10482`), `email`, `customer_name`, `shipping_address` (jsonb), `shipping_method`, `shipping_cents`, `subtotal_cents`, `discount_cents`, `promo_code`, `total_cents`, `payment_method`, `payment_status` (`pending | paid | failed | expired | refunded`), `midtrans_order_id`, `midtrans_transaction_id`, `midtrans_snap_token`, `status` (`pending_payment | paid | processing | shipped | delivered | cancelled`), `tracking_number`, `carrier`, `created_at`
6. **`order_items`** — `id`, `order_id`, `product_id`, `variant_id`, `title`, `variant_label`, `unit_price_cents`, `quantity`
7. **`profiles`** — `id` (references `auth.users`), `email`, `full_name`, `role` (`customer | admin`), `segment` (`new | repeat | vip`), `created_at`

### Row Level Security (RLS)
- Public `SELECT` on active `products`, `product_variants`, `drops`, and active `promos` (by code lookup).
- Public `INSERT` on `orders` and `order_items` for storefront checkout (validated via Server Action / Route Handler).
- `admin` role required for all `INSERT` / `UPDATE` / `DELETE` on catalog, variants, drops, promos, and order status/fulfillment updates.

### Seed Data (`supabase/seed.sql`)
- Exact ZeroShop catalog: `Logo Tee — Black` ($28), `Logo Tee — White` ($28), `Grid Tee — Violet` ($30), `Zero Hoodie — Black` ($64), `Zip Hoodie — Lilac` ($68 -> $54), `Studio Hoodie — Grey` ($64, sold out), `Desk Mousepad XL` ($36), `Mousepad M` ($22), `Acrylic Keychain` ($9), `Metal Keychain` ($12), `Pixel Keychain Set` ($18, low stock).
- `DROP 01 // AUTUMN-WINTER CAPSULE` + upcoming `DROP 02 // DESK EDITION` & `ARCHIVE RESTOCK`.
- Promo codes: `ZERO10` (10% off), `DROP01VIP` ($15 off $75+), `FREESHIP` (scheduled).
- Sample orders (`#ZS-10482` etc.) and customers for immediate Admin Dashboard testing.

---

## 3. Storefront Routes (`src/app/(store)/`)
- **Shared Shell:** Announcement Bar, responsive Desktop/Mobile Header with live cart badge, Footer, global Cart Context (`localStorage` persisted) + right-side **Cart Drawer**.
- **`/` (Home):** Diagonal split Hero (`NEW DROP 01`, tilted featured card + washi tape), Category tiles, New Arrivals 4-col grid, Obsidian Limited Drop countdown strip, Best Sellers grid, Lilac Newsletter bar.
- **`/shop` (Product Listing):** Left filter sidebar (category, size, color, price range, in-stock), sort dropdown, 3-col grid, pagination (URL query params).
- **`/products/[slug]` (Product Detail):** Image gallery + thumbnails, title/rating/price/sale price, color swatches, size/variant selector, live stock status, Qty + Add to Cart + wishlist, accordions (Details, Shipping, Returns), "You may also like" row, mobile sticky Add-to-Cart bar.
- **`/cart` (Cart Page):** Line items table, `ZERO10` promo validation against Supabase, sticky Order Summary.
- **`/checkout` (1-Page Checkout):** Simplified secure header, `01 Contact`, `02 Shipping Address`, `03 Shipping Method` (Standard $5 / Free >$50, Express $15), `04 Payment` (**Midtrans Snap Sandbox** — triggers Snap popup supporting Sandbox Card, Virtual Account, QRIS, and GoPay).
- **`/orders/[code]` (Order Success / Payment Status):** Confirmation badge + tilted `THANK YOU!` tape, `#ZS-xxxxx` order summary, live payment status (`pending` / `paid`), retry payment button if pending, Continue Shopping CTA.

### Midtrans Sandbox Payment Flow (`src/app/api/`)
- **`POST /api/checkout/midtrans`:** Validates cart items & promo against Supabase, inserts the order as `pending_payment`, converts total to integer IDR for Midtrans `gross_amount` (using a configurable sandbox FX rate, or direct IDR), calls Midtrans Sandbox Snap API (`https://app.sandbox.midtrans.com/snap/v1/transactions`) with `MIDTRANS_SERVER_KEY`, saves `midtrans_snap_token`, and returns `{ token, order_code }` to open `window.snap.pay(token)`.
- **`POST /api/webhooks/midtrans`:** Receives Midtrans payment notifications, verifies `SHA-512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)` signature, updates `payment_status` & `status` (`capture`/`settlement` -> `paid`, `expire`/`cancel`/`deny` -> `cancelled`), and deducts `product_variants` stock on settlement.
- **Env Vars:** `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION=false`.

---

## 4. Admin Dashboard Routes (`src/app/admin/`)
- **Auth Guard:** `/admin/login` (Supabase Auth) + middleware protecting `/admin/*`, with `NEXT_PUBLIC_ADMIN_DEMO_MODE=true` option for local preview.
- **Shell:** `AdminSidebar` (`248px`) + `AdminTopbar` on `#F4F1FA` canvas.
- **`/admin` (Overview):** 4 KPI cards, 7-day Revenue bar chart, Top Selling Merch, Recent Orders table, Low Stock Alerts.
- **`/admin/products` (Products List):** Search, category/stock filters, catalog table with status pills & pagination.
- **`/admin/products/[id]` & `/admin/products/new` (Product Editor):** General Info, Media Gallery slots, `XS–XXL` Variants & Stock Matrix, Status/Pricing/Organization sidebar cards.
- **`/admin/orders` (Orders + Detail Drawer):** Status filter tabs, orders table, slide-over **Order Detail Drawer** (customer/shipping, line items, totals, tracking input, carrier select, `MARK AS SHIPPED` & `REFUND ORDER`).
- **`/admin/drops` (Inventory & Drops):** Obsidian `DROP 01` control panel + upcoming drops + live Stock Ledger with `+10` / `+25` quick-restock actions.
- **`/admin/customers` (Customers & Promos):** Active/scheduled promo code cards (`+ CREATE PROMO`) + segmented Customers Directory table (`VIP`, `REPEAT`, `NEW`).

---

## 5. Build Milestones
- [x] **M0:** FigCraft UI mockups (Storefront Desktop + Mobile + Admin Dashboard)
- [x] **M1:** Next.js + Tailwind + Supabase client scaffold, `PLAN.md`, GitHub repo init & push
- [x] **M2:** Apply Supabase SQL migrations, RLS policies, and seed data to `ZEROSHOP` project
- [x] **M3:** Storefront & Midtrans Sandbox Checkout
  - [x] **M3.1 — Foundation, Store Shell & Cart Drawer:** ZeroShop UI primitives, product artwork/helpers, `CartProvider` (`localStorage`), slide-over Cart Drawer, Announcement Bar, responsive Header + Footer (`src/app/(store)/layout.tsx`)
  - [x] **M3.2 — Home Page (`/`):** Diagonal split Hero (`NEW DROP 01`, tilted card + washi tape), Category tiles, New Arrivals grid, Obsidian Limited Drop countdown strip, Best Sellers grid, Lilac Newsletter bar (wired to Supabase)
  - [x] **M3.3 — Shop / Catalog (`/shop`):** Filter sidebar (category, size, color, price, in-stock), sort dropdown, URL query param sync, 3-col grid & pagination
  - [x] **M3.4 — Product Detail (`/products/[slug]`):** Gallery + thumbnails, color swatches, size/variant stock selector, Qty + Add to Cart + wishlist, Details/Shipping/Returns accordions, related items, mobile sticky ATC bar
  - [x] **M3.5 — Cart Page (`/cart`):** Line items table, quantity/remove controls, live promo code validation (`ZERO10`, `DROP01VIP`), sticky Order Summary
  - [x] **M3.6 — Checkout (`/checkout`), Midtrans Sandbox Snap & Order Status (`/orders/[code]`):** 1-page checkout, `POST /api/checkout/midtrans`, `POST /api/webhooks/midtrans` (SHA-512 verification + atomic stock deduction), and `/orders/[code]` live status + retry payment
- [ ] **M4:** Admin Dashboard (`/admin/*`)
  - [x] **M4.1 — Admin Shell & Auth Guard:** Supabase Auth middleware, `/admin/login`, `requireAdminAccess()` helper (with `NEXT_PUBLIC_ADMIN_DEMO_MODE` support), `AdminSidebar` (`248px`) + `AdminTopbar` on `#F4F1FA` canvas
  - [ ] **M4.2 — Overview (`/admin`):** 4 KPI cards, 7-day Revenue bar chart, Top Selling Merch, Recent Orders table, Low Stock Alerts
  - [ ] **M4.3 — Products & Editor (`/admin/products`, `/admin/products/new`, `/admin/products/[id]`):** Search, category/stock filters, catalog table, and full product + `XS–XXL` variants/stock editor
  - [ ] **M4.4 — Orders + Detail Drawer (`/admin/orders`):** Status filter tabs, orders table, slide-over Order Detail Drawer (shipping, items, Midtrans telemetry, tracking/carrier input, `MARK AS SHIPPED` & `REFUND ORDER`)
  - [ ] **M4.5 — Inventory & Drops (`/admin/drops`):** Obsidian `DROP 01` control panel, upcoming drops, and live Stock Ledger with `+10` / `+25` quick-restock actions
  - [ ] **M4.6 — Customers & Promos (`/admin/customers`):** Active/scheduled promo code cards (`+ CREATE PROMO`) + segmented Customers Directory (`VIP`, `REPEAT`, `NEW`)
- [ ] **M5:** End-to-end verification (browse -> add to cart -> Midtrans Sandbox checkout & webhook -> view paid order in Admin -> mark shipped)
