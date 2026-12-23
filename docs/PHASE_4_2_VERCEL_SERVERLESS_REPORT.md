# ShopSphere — Phase 4.2: Vercel Serverless Backend Implementation Report

**Date:** December 23, 2026  
**Target:** Vercel Serverless Functions (`Node.js 24.x` via `package.json#engines.node`) · Neon PostgreSQL · Prisma `6.19.3` (unchanged)  
**Strict Restrictions Respected:** No Prisma upgrade, no schema/migration changes, no frontend changes, no email provider added, no secret modifications, no deployment performed, and no weakened security middleware.

---

## 1. Files Created & Modified

### Created
- [api/index.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/backend/api/index.ts) — Vercel Serverless Function entrypoint exporting the shared Express 5 `app` instance (`export default app;`) without invoking `app.listen()`.
- [vercel.json](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/backend/vercel.json) — Modern Vercel config (`$schema`) rewriting `/api/(.*)` → `/api/index` with no obsolete `builds`/`routes` keys and no frontend routes.
- [PHASE_4_2_VERCEL_SERVERLESS_REPORT.md](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/docs/PHASE_4_2_VERCEL_SERVERLESS_REPORT.md) — This report.

### Modified
- [app.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/backend/src/app.ts) — Exported singleton `export const app = createApp();` alongside existing `createApp()`, and added `.filter(Boolean)` when parsing comma-separated `CORS_ORIGIN`.
- [server.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/backend/src/server.ts) — Updated to import the shared `app` instance from `./app.js` while preserving `app.listen(env.PORT)` and graceful `SIGINT`/`SIGTERM` shutdown for local development.
- [prisma.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/backend/src/lib/prisma.ts) — Changed `globalForPrisma.prisma = prisma` to run unconditionally so a single `PrismaClient` instance is reused across both development hot-reloads and warm Vercel serverless invocations. Never disconnects per request.

---

## 2. Vercel Handler Architecture

```text
Vercel Edge → /api/v1/*
  → vercel.json rewrite: /api/(.*) → /api/index
  → backend/api/index.ts (exports Express `app`)
  → backend/src/app.ts (helmet, cors, json, cookieParser, /api/v1 router, errorHandler)
  → backend/src/lib/prisma.ts (global singleton → Neon pooled DATABASE_URL)
```

- **Zero duplicate routes or middleware:** `api/index.ts` imports the single `app` instance created in `src/app.ts`.
- **No duplicate `/api/v1` prefix:** Express mounts `apiRouter` at `/api/v1`, and the Vercel rewrite forwards `/api/(.*)` intact to `/api/index`.
- **No `app.listen()` in serverless:** Only `src/server.ts` invokes `app.listen()`.
- **Node.js 24.x selection:** Configured via `"engines": { "node": ">=24.0.0" }` in `backend/package.json` (no obsolete `runtime` strings in `vercel.json`).

---

## 3. Prisma Singleton Implementation

- Caches `PrismaClient` on `globalThis` across both development and production environments.
- Preserves `DATABASE_URL` (Neon pooled runtime) and `DIRECT_URL` (migrations via `prisma migrate deploy`).
- Never instantiates a client or calls `$disconnect()` per HTTP request.
- Prisma remains pinned at `6.19.3` with zero schema or migration changes.

---

## 4. Local Development Compatibility

- `npm run dev:backend` continues to run `tsx watch src/server.ts`, listening on `http://localhost:5000` with graceful `SIGINT`/`SIGTERM` shutdown disconnecting Prisma.
- `npm run build:backend` (`tsc -p tsconfig.json`) compiles `src/**/*.ts` cleanly into `dist/`.

---

## 5. Verification Results

| Check | Command | Exit Code | Result |
| --- | --- | --- | --- |
| Backend Typecheck | `npm run typecheck:backend` | `0` | **PASSED** |
| Backend ESLint | `npm run lint:backend` | `0` | **PASSED** |
| Backend Build | `npm run build:backend` | `0` | **PASSED** |
| Prisma Validate | `npm --prefix backend run prisma:validate` | `0` | **PASSED** (`schema.prisma` valid) |
| Backend Integration Tests | `npm --prefix backend test` | `0` | **PASSED — 24 / 24** (`0` failed, `4` suites, `296.5s` against live Neon PostgreSQL) |

### Test Suites Passed (24/24)
- **Phase 3.3 Authentication & RBAC:** 9/9 passed
- **Phase 3.5 Cart & Wishlist APIs:** 5/5 passed
- **Phase 3.4 Category & Product APIs:** 5/5 passed
- **Phase 3.6 Addresses, Checkout & Orders APIs:** 5/5 passed

---

## 6. Remaining Deployment Blockers

1. **Vercel Environment Variables:** Populate all required backend & frontend production variables on Vercel (`NODE_ENV=production`, `TRUST_PROXY=true`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none` for separate `*.vercel.app` origins or `lax` on shared custom domain subdomains, exact `CORS_ORIGIN`, pooled `DATABASE_URL`, unpooled `DIRECT_URL`, strong `JWT_ACCESS_SECRET`, `SEED_DEMO_USERS=false`, and `NEXT_PUBLIC_API_BASE_URL`).
2. **Preview Smoke Test:** Verify live cross-origin HTTP-only cookies on Vercel preview URLs after deploying (not yet deployed).
3. **Optional Post-Launch:** Configure a transactional email provider for password recovery (`emailDeliveryConfigured` remains `false`).

**Stopping after Phase 4.2. Do not begin Phase 4.3 until approved.**
