# ShopSphere — Phase 4.1: Production Configuration Audit

**Date:** December 23, 2026  
**Target Architecture:** Frontend (Vercel) · Backend (Vercel Serverless) · Database (Neon PostgreSQL)  
**Prisma Version:** `6.19.3` (kept unchanged)  
**Mode:** Read-only audit — **no files modified, no deployment performed, no secrets exposed.**

---

## Summary Matrix

| # | Audit Area | Status | Key Finding |
| --- | --- | --- | --- |
| 1 | Environment Variables | **NEEDS CONFIGURATION** | Safe `.env.example` templates exist; `frontend/src/lib/env.ts` silently falls back to `http://localhost:5000/api/v1` if `NEXT_PUBLIC_API_BASE_URL` is unset in production. |
| 2 | Authentication & Cookies | **NEEDS CONFIGURATION** | `httpOnly: true`, auto-`secure: true` in prod/`none`, and scoped paths (`/`, `/api/v1/auth`) are well-configured. Separate Vercel projects on `*.vercel.app` are cross-site under the Public Suffix List → **must** set `COOKIE_SAME_SITE=none` (and note browser third-party cookie restrictions unless using custom subdomains on one domain). |
| 3 | CORS & Proxy | **NEEDS CONFIGURATION** | Exact-origin `cors({ origin: env.CORS_ORIGIN.split(...), credentials: true })` is safe. `TRUST_PROXY` defaults to `false` and **must** be set to `true` on Vercel. |
| 4 | Database (Neon + Prisma) | **NEEDS CONFIGURATION** | Pooled `DATABASE_URL` + unpooled `DIRECT_URL` supported. `backend/src/lib/prisma.ts` only caches `globalForPrisma.prisma` when `NODE_ENV !== "production"`; caching in production too is recommended for warm Vercel invocations. |
| 5 | Email (Password Reset) | **FAIL (Not Configured)** | No email provider installed. `backend/src/routes/auth.ts` returns `emailDeliveryConfigured: false`; `backend/src/lib/auth-mailer.ts` is an honest no-op mailer. |
| 6 | Admin Functionality | **NEEDS CONFIGURATION** | Overview KPIs, Products, Categories, Orders, and Inventory are live. Customers, Analytics, Settings, and Profile Editing remain demo/local-only (missing backend APIs). |
| 7 | Vercel Deployment Setup | **FAIL (Blocker)** | **No `vercel.json` and no `backend/api/index.ts` entrypoint.** `backend/src/server.ts` unconditionally calls `app.listen(env.PORT)` instead of exporting the Express app as a Vercel handler. |

---

## 1. Environment Variables — `NEEDS CONFIGURATION`

### Backend Required Production Variables (names only)
- `NODE_ENV` (`production`)
- `TRUST_PROXY` (`true` on Vercel)
- `CORS_ORIGIN` (exact frontend HTTPS origin, comma-separated if multiple — no trailing slash, no `*`)
- `DATABASE_URL` (Neon **pooled** `-pooler` URL with `sslmode=require`)
- `DIRECT_URL` (Neon **direct** unpooled URL with `sslmode=require`, used for `prisma migrate deploy`)
- `JWT_ACCESS_SECRET` (random ≥ 32 chars)
- `JWT_ACCESS_EXPIRES_IN` (e.g. `15m`)
- `JWT_COOKIE_NAME` (`shopsphere_session`)
- `JWT_REFRESH_COOKIE_NAME` (`shopsphere_refresh`)
- `JWT_REFRESH_EXPIRES_DAYS` (e.g. `7`)
- `PASSWORD_RESET_TOKEN_TTL_MINUTES` (e.g. `30`)
- `COOKIE_SECURE` (`true`)
- `COOKIE_SAME_SITE` (`none` for separate `*.vercel.app` origins; `lax` if same-site subdomains on one custom domain)
- `BCRYPT_SALT_ROUNDS` (`12`)
- `SEED_DEMO_USERS` (`false`)

### Frontend Required Production Variables (names only)
- `NEXT_PUBLIC_APP_NAME` (`ShopSphere`)
- `NEXT_PUBLIC_APP_URL` (frontend HTTPS origin)
- `NEXT_PUBLIC_API_BASE_URL` (backend HTTPS origin + `/api/v1`)

### Missing / Unsafe Defaults
- `backend/src/config/env.ts` defaults `COOKIE_SECURE=false`, `COOKIE_SAME_SITE=lax`, `TRUST_PROXY=false`, and `CORS_ORIGIN=http://localhost:3000` (must be overridden in Vercel project env settings).
- `frontend/src/lib/env.ts` falls back to `http://localhost:5000/api/v1` when `NEXT_PUBLIC_API_BASE_URL` is undefined.
- **Note:** `DATABASE_URL`, `DIRECT_URL`, and `JWT_ACCESS_SECRET` are `.optional()` at schema parse time and validated lazily via `require*()` helpers; ensure all three are set in Vercel before first request.

---

## 2. Authentication & Cookies — `NEEDS CONFIGURATION`

Inspected: `backend/src/lib/jwt.ts` and `backend/src/middleware/auth.ts`.
- Access token: HS256 JWT, `httpOnly: true`, path `/`, `maxAge` parsed from `JWT_ACCESS_EXPIRES_IN` (`15m` default).
- Refresh token: opaque hashed token stored in PostgreSQL `refresh_sessions`, `httpOnly: true`, path `/api/v1/auth`, `maxAge` from `JWT_REFRESH_EXPIRES_DAYS` (`7` days default).
- `secure` automatically evaluates `true` when `COOKIE_SECURE=true`, `NODE_ENV=production`, or `COOKIE_SAME_SITE=none`.
- **Cross-site Vercel consideration:** Two separate `*.vercel.app` projects are treated as **cross-site** by browsers (`vercel.app` is on the Public Suffix List). That requires `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true`. **Better long-term:** attach custom subdomains under one registrable domain (e.g. `shop.example.com` + `api.example.com`) so `SameSite=lax` works without third-party cookie blocking in Safari/iOS. No `domain` attribute is set currently, which keeps cookies host-only (safest default).

---

## 3. CORS & Proxy — `NEEDS CONFIGURATION`

Inspected: `backend/src/app.ts`.
- `cors({ origin: env.CORS_ORIGIN.split(",").map((o) => o.trim()), credentials: true })` — exact origin matching with credentials enabled. Recommend adding `.filter(Boolean)` to guard against trailing commas.
- `if (env.TRUST_PROXY) app.set("trust proxy", 1);` — **must** set `TRUST_PROXY=true` on Vercel so Express recognizes HTTPS and client IP headers for rate limiting.

---

## 4. Database (Neon PostgreSQL + Prisma 6.19.3) — `NEEDS CONFIGURATION`

Inspected: `backend/src/lib/prisma.ts`, `backend/prisma/schema.prisma` (prior check).
- `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) are properly separated for Neon + Prisma 6.
- **Improvement needed:** `backend/src/lib/prisma.ts` skips caching `globalForPrisma.prisma` when `NODE_ENV === "production"`. For Vercel serverless functions, caching on `globalThis` unconditionally avoids creating extra PrismaClient instances across warm invocations.
- **Migration step:** Run `prisma migrate deploy` (using `DIRECT_URL`) as a release step — **never** run `prisma migrate dev` in production.

---

## 5. Email (Password Recovery) — `FAIL (Not Configured)`

Inspected: `backend/src/lib/auth-mailer.ts` (referenced by `backend/src/routes/auth.ts:133`).
- `emailDeliveryConfigured: false` is hardcoded; no provider (`resend`, `nodemailer`, `@sendgrid/mail`, etc.) is installed in `backend/package.json`.
- **To enable production password recovery:** install a transactional email provider SDK (e.g., Resend), implement sending inside `backend/src/lib/auth-mailer.ts` using new env vars (`EMAIL_FROM`, `RESEND_API_KEY` or `SMTP_*`), and flip `emailDeliveryConfigured` based on real configuration.

---

## 6. Admin Functionality — `NEEDS CONFIGURATION`

- **Live (API-backed):** `/admin` overview KPIs & recent orders, `/admin/products*` CRUD, `/admin/categories` CRUD (active list only), `/admin/orders*` & state-machine status updates, `/admin/inventory` stock adjustments.
- **Demo / Local-Only (Missing Backend APIs):**
  - `/admin/customers` — no `GET /api/v1/admin/customers`
  - `/admin/analytics` — no `GET /api/v1/admin/analytics`
  - `/admin/settings` — no `GET/PATCH /api/v1/admin/settings`
  - `/admin/profile` (editing) — no `PATCH /api/v1/auth/me`
  - Inactive categories listing — no `GET /api/v1/admin/categories`
  - Product/category image uploads — no multipart upload endpoint

---

## 7. Vercel Deployment Configuration — `FAIL (Blocker)`

No `vercel.json` exists in root, `frontend/`, or `backend/`, and no `backend/api/` serverless entrypoint exists.

### Frontend Vercel Project
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Install Command:** `npm install`
- **Framework Preset:** Next.js (auto-detected)

### Backend Vercel Project (Requires Code Change Before Deploy)
- **Blocker:** `backend/src/server.ts` calls `app.listen(env.PORT)` unconditionally and never exports `app`. Vercel Serverless Functions expect an exported Express handler (e.g., `backend/api/index.ts` exporting `createApp()`) and a `backend/vercel.json` rewrite routing `/(.*)` → `/api/index`.
- **Root Directory:** `backend`
- **Build Command:** `npm run prisma:generate && npm run build`
- **Pre-deploy / CI Migration Command:** `npm run prisma:migrate:deploy`

---

## Exact Files Requiring Changes (Before Production Deploy)

1. `backend/api/index.ts` *(new)* — export Express app (`createApp()`) as Vercel serverless handler.
2. `backend/vercel.json` *(new)* — rewrite all routes to `/api/index` and configure Node runtime.
3. `backend/src/lib/prisma.ts` — cache `globalForPrisma.prisma` in production too for warm serverless reuse.
4. `backend/src/app.ts` — add `.filter(Boolean)` on `CORS_ORIGIN` split (minor hardening).
5. `frontend/src/lib/env.ts` — optionally warn/fail fast if `NEXT_PUBLIC_API_BASE_URL` is missing when `NODE_ENV === "production"`.
6. `backend/src/lib/auth-mailer.ts` + `backend/routes/auth.ts` *(only when enabling real password-reset email)*.

---

## Prioritized Remediation Plan

1. **P0 (Blocker):** Add Vercel serverless adapter (`backend/api/index.ts` + `backend/vercel.json`) and test locally/preview deploy.
2. **P0 (Blocker):** Configure all required Vercel env vars for both projects (`TRUST_PROXY=true`, `COOKIE_SECURE=true`, exact `CORS_ORIGIN`, `COOKIE_SAME_SITE=none` or custom same-site subdomains, pooled `DATABASE_URL`, unpooled `DIRECT_URL`, strong `JWT_ACCESS_SECRET`, `NEXT_PUBLIC_API_BASE_URL`).
3. **P1 (Important):** Cache PrismaClient globally in production (`backend/src/lib/prisma.ts`) and verify `GET /api/v1/health` returns `200` with `databaseConnected: true`.
4. **P1 (Important):** Run a live smoke test on preview URLs covering register → login → cart → checkout → order → admin status update (confirming cookies work across frontend/backend origins).
5. **P2 (Optional / Post-launch):** Integrate transactional email provider for password recovery and implement missing admin/profile APIs as needed.

---

## Remaining Production Blockers

1. **Missing Vercel serverless entrypoint & `vercel.json`** for the Express backend.
2. **Production environment variables** must be populated in both Vercel projects (especially cross-site cookie/CORS settings).
3. **No real email provider** for password recovery (non-blocking for core shopping, blocking for self-service password resets).
