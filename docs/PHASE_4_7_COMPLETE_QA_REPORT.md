# ShopSphere — Phase 4.7 Complete QA Report

**Date:** 2026-12-23  
**Project:** `CodeAlpha_ShopSphere`  
**Stack:** Next.js `16.5.3` (App Router) · React `19.2` · TypeScript `5.9` · Tailwind CSS `v4` · Express `5.3` · Node.js `24` · Prisma `6.19.3` · Neon PostgreSQL `18.7`  
**Environment:** Local frontend (`http://localhost:3000`), local backend (`http://localhost:5000`), Neon PostgreSQL connected (`HTTP 200` on `/api/v1/health`).

---

## Executive Summary

| Metric | Result |
| :--- | :---: |
| **Authenticated API & Security QA (Phases 4.7.4–4.7.9)** | **84 / 84 PASSED** |
| **Unauthenticated Access QA (Phase 4.7.3)** | **5 / 5 PASSED** |
| **Read-Only Catalogue & PDP API QA (Phase 4.7.2)** | **11 / 11 PASSED** |
| **Homepage Live Browser QA (Phase 4.7.1)** | **PASSED** (20/20 images, 0 console errors) |
| **Real orders left open / inventory drift** | **None** (single synthetic `cod` order cancelled; stock restored `48 → 48`) |
| **Secrets or credentials exposed** | **None** |

---

## Detailed Results by Phase

### Phase 4.7.1 — Homepage Browser QA
- **Status:** **PASS**
- 6/6 categories, 4/4 Trending, 4/4 Best Sellers, 4/4 New Arrivals rendered.
- 20/20 images loaded cleanly, `0` console errors.
- Unauthenticated `/api/v1/auth/me` settled cleanly at `401`.

### Phase 4.7.2 — Catalogue & Product Details API QA (Read-Only)
- **Status:** **11 / 11 PASS**
- Health endpoint: `status=ok`, `databaseConfigured=true`, `databaseConnected=true`.
- Categories: `count=6`.
- Pagination: `total=14`, page 1 = `6`, page 2 = `6`, `overlap=0`.
- Category filter (`electronics`): `count=7`, `nonMatching=0`.
- Price filter (`$100–$300`): `count=5`, `outOfRange=0`.
- Search & empty search: `acousticHits=1`, `emptyHits=0`.
- Sorting: `priceAscOk=true` (`min=6800`), `priceDescOk=true` (`max=129900`).
- Valid in-stock PDP (`acoustic-studio-xm5`): `priceCents=27900`, `inStock=true`, `stock=48`.
- Valid out-of-stock PDP (`pro-court-leather-ball`): `priceCents=6800`, `inStock=false`, `stock=0`.
- Related products (`acoustic-studio-xm5`): `count=4`.
- Invalid product slug: HTTP `404`.
- **Not Tested (Browser subagent paused on `429` quota):** Gallery thumbnail clicks, variant selector UI, desktop/tablet/mobile overflow on `/shop` and `/product/[slug]`.

### Phase 4.7.3 — Unauthenticated Access Checks (Read-Only)
- **Status:** **5 / 5 PASS**
- `GET /auth/me` → `401`
- `GET /cart` → `401`
- `GET /wishlist` → `401`
- `GET /admin/customers` → `401`
- `GET /admin/analytics` → `401`

### Phase 4.7.4 — Authentication & RBAC (7 / 7 PASS)
- `POST /auth/register` with synthetic `@example.invalid` account → `201`.
- Client-injected `role: "store_admin"` stripped → returned `role: customer`.
- `GET /auth/me` → `200`, email matched, `role=customer`.
- `GET /auth/protected/customer` → `200`.
- `GET /auth/protected/admin` → `403`.
- `POST /auth/logout` → `200`.
- `GET /auth/me` after logout → `401`.

### Phase 4.7.5 — Login & Refresh Token Rotation (9 / 9 PASS)
- Invalid password (`POST /auth/login`) → `401`.
- Valid login (`POST /auth/login`) → `200`, refresh cookie scoped to `Path=/api/v1/auth`.
- Refresh rotation (`POST /auth/refresh`) → `200`, new rotated refresh token issued.
- Old token replay (`POST /auth/refresh`) → `401`.
- Session-family revocation (newer token rejected on `POST /auth/refresh`) → `401`.
- Fresh login after revocation → `200`.
- Logout (`POST /auth/logout`) → `200`.
- Refresh after logout (`POST /auth/refresh`) → `401`.
- Auth after logout (`GET /auth/me`) → `401`.

### Phase 4.7.6 — Cart & Wishlist Write & Isolation QA (21 / 21 PASS)
- **Write & Validation (12 / 12 PASS):**
  - `GET /cart` and `GET /wishlist` return `{ cart }` and `{ wishlist }`.
  - `POST /cart/items` with spoofed `price`/`subtotal`/`total`/`userId` ignored client values (`unitPriceCents=27900`, `quantity=2`).
  - `PATCH /cart/items/:id` updated quantity to `3`.
  - Quantities `0` and `100` rejected with `400`.
  - Out-of-stock product rejected with `409`.
  - `DELETE /cart/items/:id` removed item cleanly.
  - `POST /wishlist/items` returned `201` and persisted (note: initial PowerShell script had an outer `@(...)` reporting quirk; confirmed via subsequent `DELETE` returning `200` and re-verified with proper wrapping in the isolation test).
  - `DELETE /wishlist/items/:productId` returned `200`.
  - Both carts/wishlists cleared and session logged out.
- **User Isolation & Unauthenticated Access (9 / 9 PASS):**
  - Anonymous `GET /cart` and `GET /wishlist` → `401`.
  - Account B cannot read Account A's cart or wishlist (`0` matching items).
  - Account B cannot `PATCH` or `DELETE` Account A's cart item (`404`).
  - Both synthetic accounts cleaned up and logged out.

### Phase 4.7.7 — Checkout Validation QA (9 / 9 PASS)
- Anonymous `POST /checkout/validate` → `401`.
- Temporary addresses created for synthetic Accounts A & B.
- Empty-cart checkout validation → `400`.
- Invalid address ID → `400`.
- Cross-user address (A using B's address) → `400`.
- Valid standard checkout + spoofed `price`/`subtotalCents`/`shippingCents`/`totalCents` → `subtotalCents=55800`, `shippingCents=0` (free above threshold), `totalCents=55800`.
- Valid express checkout → `shippingCents=2500` (`default 1500 + express 1000`), `totalCents=58300`.
- Invalid `deliveryMethod` (`"teleport"`) → `400`.
- Insufficient stock (`10` requested vs `4` available on *Apex Chrono Watch 7*) → `409`.
- **Zero orders created, zero inventory modified.** Temporary addresses and carts cleaned up.

### Phase 4.7.8 — Order Lifecycle QA (14 / 14 PASS)
- Anonymous `GET /orders` and `POST /orders` → `401`.
- Created one synthetic `cod` order with spoofed totals → `idempotentReplay=false`, server-calculated `subtotalCents=27900`, `shippingCents=0`, `totalCents=27900`, `paymentStatus != "paid"`.
- Stock decremented `48 → 47` on `acoustic-studio-xm5`.
- Idempotent replay with same `idempotencyKey` → `idempotentReplay=true`, same order ID, stock remained `47`.
- `GET /orders` contained created order; `GET /orders/:id` returned full order + item snapshot.
- Cross-user `GET /orders/:id` and `POST /orders/:id/cancel` → `404`.
- `POST /orders/:id/cancel` by owner → `status=cancelled`, stock restored `48 → 48`.
- Double-cancel attempt → `409`.
- Note: The cancelled synthetic order remains in Neon as an immutable audit/history record (linked to its synthetic address).

### Phase 4.7.9 — Admin RBAC QA (24 / 24 PASS)
- Verified `adminRouter.use(authenticate, requireAdmin)` covers all routes in `backend/src/routes/admin.ts`.
- Verified `updateStoreSettingsSchema` and `updateAdminProfileSchema` use `.strict()` to reject injected privileged fields.
- **Anonymous (`10 / 10` → `401`):** `GET/POST /admin/products`, `POST /admin/categories`, `GET /admin/orders`, `PATCH /admin/orders/x/status`, `GET /admin/customers`, `GET /admin/analytics`, `GET/PATCH /admin/settings`, `PATCH /admin/profile`.
- **Customer (`14 / 14` → `403`):** `GET/POST /admin/products`, `PATCH/DELETE /admin/products/x`, `POST /admin/categories`, `PATCH/DELETE /admin/categories/x`, `GET /admin/orders`, `PATCH /admin/orders/x/status`, `GET /admin/customers`, `GET /admin/analytics`, `GET/PATCH /admin/settings`, `PATCH /admin/profile`.
- **Zero data modified.** Synthetic customer logged out.

---

## Remaining / Not Tested Before Production Sign-Off

1. **Authenticated Admin Operations (requires seeded/authorized `store_admin` or `ops_manager` account):**
   - Admin CRUD for products/categories, order status state machine transitions, customer directory listing, analytics aggregations, settings persistence, and admin profile updates in a live browser.
2. **Manual Browser Responsive & Visual QA:**
   - `/shop` and `/product/[slug]` gallery thumbnail switching, variant selectors, desktop (`1440×900`), tablet, and mobile (`390×844`) overflow checks (automated browser subagent was paused on `429` quota).
3. **Production Email Delivery (Resend):**
   - Live password-reset email delivery requires a verified sending domain and live `RESEND_API_KEY` + `EMAIL_FROM` in Vercel.
4. **Pre-existing Prisma 6 Audit Advisories:**
   - `npm --prefix backend audit --omit=dev` flags 4 high-severity CLI/config-time advisories solely under `prisma@6.19.3` (`deepmerge-ts`, `effect`). Keep Prisma pinned at `6.19.3`; do not run `npm audit fix --force`.

---

## Recommended Path to Deployment

1. **Credential rotation:** Rotate the Neon database password in the Neon Console (since a connection string was previously pasted in chat) and update `backend/.env` and Vercel environment variables.
2. **Final regression check:** Run frontend/backend `typecheck`, `lint`, and `build` if any code changes are made.
3. **Configure Vercel environment variables:**
   - Backend: `DATABASE_URL` (pooled, `sslmode=require`, `connect_timeout=30`), `DIRECT_URL` (direct), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN`, `FRONTEND_APP_URL`, `TRUST_PROXY=true`, `COOKIE_SECURE=true`, `COOKIE_HTTP_ONLY=true`, `COOKIE_SAME_SITE=none` (for separate `*.vercel.app` domains; `lax` for shared custom-domain subdomains), `SEED_DEMO_USERS=false`, `RESEND_API_KEY`, `EMAIL_FROM`.
   - Frontend: `NEXT_PUBLIC_API_BASE_URL` (ending in `/api/v1`).
4. **Deploy backend to Vercel** and verify `GET /api/v1/health` returns `200`.
5. **Deploy frontend to Vercel** and run production smoke tests (homepage, `/shop`, `/product/[slug]`, login/logout, cart, checkout validation, and admin access boundary).
