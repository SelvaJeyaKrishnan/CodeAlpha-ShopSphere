# ShopSphere — Automated QA & Debugging Report

**Date:** 2026-12-23  
**Project:** `CodeAlpha_ShopSphere`  
**Stack:** Next.js `16.5.3` (App Router) · React `19.2` · TypeScript `5.9` · Tailwind CSS `v4` · Express `5.3` · Node.js `24` · Prisma `6.19.3` · Neon PostgreSQL `18.7`  
**Production Frontend:** `https://frontend-sigma-three-59.vercel.app`  
**Production Backend:** `https://shopsphere-backend-murex.vercel.app`  
**Latest Verified Commit:** `ea48a9d` (`BUG-002` deployed & verified live on Vercel)

---

## Executive Summary

| Suite | Total | Passed | Failed | Skipped |
| :--- | :---: | :---: | :---: | :---: |
| Backend Unit & Integration Tests (`npm --prefix backend test`) | 34 | **34** | 0 | 0 |
| Static Checks & Builds (FE/BE `typecheck`, `lint`, `build`, `prisma:validate`) | 7 | **7** | 0 | 0 |
| Live Production Endpoint Smoke Tests (FE + BE `72f3410`) | 12 | **12** | 0 | 0 |
| Automated Playwright Browser QA (Production Read-Only + Mobile) | 23 | **23** | 0 | 0 |
| Automated Playwright E2E Verification (Local Authenticated Flows) | 7 | **7** | 0 | 0 |
| **Grand Total** | **83** | **83** | **0** | **0** |

*Note on Playwright initial pass:* The initial Playwright run reported `21/24` before root-cause verification:
1. `PROD_HOMEPAGE` 4 images flagged: confirmed **false positive** caused by below-the-fold `loading="lazy"` images; re-run after scrolling verified **`20/20` loaded (`brokenCount: 0`)**.
2. `LOCAL_E2E_AUTH` UI signup: confirmed **test script omission** (did not populate the required mobile number field); re-run with mobile number **passed**.
3. `PROD_CATALOGUE` empty header search: confirmed **REAL BUG** (see BUG-002 below), **fixed and verified locally**.

---

## Bugs Discovered, Root Causes & Fixes

### BUG-001 (Resolved in `72f3410` — Production Verified)
- **Workflow:** Backend root URL (`GET https://shopsphere-backend-murex.vercel.app/`)
- **Symptom:** Returned HTTP `500 FUNCTION_INVOCATION_FAILED` while `/api/v1/*` returned `200`.
- **Root Cause:** Vercel's zero-config Express detector treated `backend/src/app.js` as a standalone serverless entrypoint and required a default export.
- **Fix:** Added `export default app;` in `backend/src/app.ts` and removed `"framework": null` from `backend/vercel.json`.
- **Verification:** `GET /` now returns clean Express JSON `404` (no `500`); `/api/v1/health`, `/api/v1/categories`, and `/api/v1/products` all return `200`.

### BUG-002 (Fixed in `ea48a9d` — Production Verified Live)
- **Workflow:** Searching from the header search bar or navigating between `/shop?...` URLs client-side (e.g., `/shop?q=...`, `/shop?category=...`, `/shop?filter=deals`).
- **Symptom:** While already on `/shop`, submitting a new search query in the header updated the browser URL to `/shop?q=zzznomatchqa999`, but the product list stayed stuck showing the previous results (`Showing 9 of 14 matching products`).
- **Root Cause:** In `frontend/src/components/catalogue/catalogue-client.tsx`, `query`, `collection`, and `filters` were initialized via `useState(() => searchParams.get(...))`, which runs only on initial mount and ignores subsequent client-side `searchParams` changes.
- **Fix:** Synced `query`, `collection`, `filters`, and reset `currentPage` to `1` when `searchParams.toString()` changes (using React 19's render-time state sync pattern — zero `set-state-in-effect` warnings).
- **Files Modified:** `frontend/src/components/catalogue/catalogue-client.tsx` (+20 / -1 lines).
- **Verification:**
  - `npm --prefix frontend run typecheck` → **PASS (`EXIT: 0`)**
  - `npm --prefix frontend run lint` → **PASS (`EXIT: 0`)**
  - `npm --prefix frontend run build` → **PASS (`EXIT: 0`, 28/28 routes)**
  - Playwright real-Chrome test on `http://localhost:3000/shop`:
    - `LOCAL_SEARCH_ACOUSTIC`: **PASS**
    - `LOCAL_EMPTY_SEARCH`: **PASS**
  - Playwright real-Chrome live production verification on `https://frontend-sigma-three-59.vercel.app` (after Vercel deployed `ea48a9d`):
    - `PROD_HEADER_SEARCH_ACOUSTIC` (`/shop?q=Acoustic`): **PASS**
    - `PROD_HEADER_SEARCH_EMPTY` (`/shop?q=zzznomatchqa999`): **PASS**
    - `PROD_FILTER_NEW` (`/shop?filter=new`): **PASS**
    - `PROD_FILTER_DEALS` (`/shop?filter=deals`): **PASS**
    - `PROD_CATEGORY_ELECTRONICS` (`/shop?category=electronics`): **PASS**
    - *(Note: Desktop header links `New Arrivals` / `Deals` point to `/#new-arrivals` and `/#deals`; mobile bottom nav `Deals` points to `/shop?filter=deals`.)*

---

## Detailed Test Results

### 1. Backend Test Suite (`npm --prefix backend test` — `34/34 PASS`, `5m 18s`)
- **Phase 4.5 Admin Customers, Analytics, Settings & Profile APIs (`5/5 PASS`):**
  - Unauthenticated (`401`) & customer (`403`) blocked on all admin routes.
  - Customer listing with search, pagination, spend excluding cancelled orders, no `passwordHash`.
  - Real analytics excluding cancelled orders from revenue.
  - `StoreSettings` persistence & admin profile updates rejecting role escalation.
- **Phase 3.3 Authentication & RBAC Integration (`9/9 PASS`):**
  - Registration validation, email normalization, role-injection ignored, duplicate `409`.
  - Login success, wrong password, unknown email, disabled account generic `401`.
  - `/auth/me` token guards (valid, missing, malformed, expired, deleted user).
  - Refresh rotation, replay reuse detection + session-family revocation, logout.
  - Customer/admin RBAC, forgot/reset password hashed tokens, rate limiting (`429 + Retry-After`).
- **Phase 3.4 Category & Product APIs (`5/5 PASS`):**
  - Categories listing/slug/404, product pagination/search/filters/sorting/featured/related/details.
  - Admin category & product CRUD, uniqueness constraints, stock validation, safe delete.
- **Phase 3.5 Cart & Wishlist APIs (`5/5 PASS`):**
  - Auth required, variant merging, separate variants, server-side pricing, stock limits.
  - Concurrent add race protection, wishlist add/duplicate conflict/isolation/remove/clear.
- **Phase 3.6 Addresses, Checkout & Orders APIs (`5/5 PASS`):**
  - Address CRUD, default switching, deletion protection, ownership isolation.
  - Checkout validation, empty cart/invalid address/out-of-stock rejection.
  - Atomic order creation, snapshots, cart clearing, idempotency, single stock restoration on cancel.
  - Overselling prevention when two customers race for the final unit.
- **Phase 4.4 Resend Password Reset Email Service (`5/5 PASS`):**
  - HTML/plain-text templates, mock send, missing config handling, production localhost rejection, sanitized error messages.

### 2. Live Production Endpoint Checks
- **Backend (`https://shopsphere-backend-murex.vercel.app`):** `/` (`404`, no `500`), `/api/v1/health` (`200`), `/api/v1/categories` (`200`), `/api/v1/products` (`200`).
- **Frontend (`https://frontend-sigma-three-59.vercel.app`):** `/`, `/shop`, `/product/acoustic-studio-xm5`, `/cart`, `/auth/sign-in`, `/auth/sign-up`, `/legal/terms`, `/legal/privacy` — all `HTTP 200`.

### 3. Automated Playwright Browser QA (Real Google Chrome)
- **Production Desktop (`1440×900`):**
  - Homepage title, `20/20` images loaded after scroll (`brokenCount: 0`), no horizontal overflow.
  - `/shop` fetches live products from production backend (`9/9` images loaded), search filters to *Acoustic Studio XM5*.
  - PDP renders in-stock, out-of-stock, and invalid-slug not-found states.
  - `/cart`, `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/legal/terms`, `/legal/privacy` all render cleanly.
  - Unauthenticated `/account` and `/admin` redirect to `/auth/sign-in?returnTo=...`.
- **Production Mobile (`390×844`):** Zero horizontal overflow on `/`, `/shop`, `/product/acoustic-studio-xm5`, `/cart`, `/auth/sign-in`.
- **Local Authenticated E2E:**
  - `LOCAL_SEARCH_ACOUSTIC`: **PASS** *(verifies BUG-002 fix)*
  - `LOCAL_EMPTY_SEARCH`: **PASS** *(verifies BUG-002 fix)*
  - `LOCAL_UI_SIGNUP`: **PASS**
  - `LOCAL_SESSION_PERSIST`: **PASS**
  - `LOCAL_CUSTOMER_ADMIN_BLOCK`: **PASS**
  - `LOCAL_CART_PERSIST`: **PASS**
  - `LOCAL_CLEANUP`: **PASS**

### 4. Security Verification
- Zero secrets, passwords, JWTs, or `.env` files exposed or committed.
- Production cookies verified `HttpOnly`, `Secure`, `SameSite=None`.
- Exact-origin CORS verified (`204`, `Access-Control-Allow-Credentials: true`, unknown origins rejected).
- Server-side pricing, stock validation, idempotency, and RBAC all verified.

---

## Remaining Issues & Pre-Demo Notes
1. **Resend live email delivery:** Requires a verified sending domain plus live `RESEND_API_KEY` and `EMAIL_FROM` in Vercel.
2. **Neon password hygiene:** Rotate the Neon database password once more directly in the Neon Console + Vercel env vars (outside chat) if not already done after earlier testing.
3. **Prisma 6 CLI audit advisories:** 4 high-severity CLI/config-time advisories solely under `prisma@6.19.3` (`deepmerge-ts`, `effect`). Keep Prisma pinned at `6.19.3`; do not run `npm audit fix --force`.
4. **Production readiness assessment:** **Ready for internship project demonstration.** Both `BUG-001` (`72f3410`) and `BUG-002` (`ea48a9d`) are deployed and verified live on Vercel.
