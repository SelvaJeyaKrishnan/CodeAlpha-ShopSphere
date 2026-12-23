# ShopSphere — Phase 4.3: Production Environment Configuration Report

**Date:** December 23, 2026  
**Architecture:** Frontend (Vercel) · Backend (Vercel Serverless Functions) · Database (Neon PostgreSQL) · Node.js `24.x` · Prisma `6.19.3` (unchanged)  
**Mode:** Audit & documentation only — **no deployment, no secret generation/exposure, no schema/migration/logic changes.**

---

## 1. Exact Environment Variables by Vercel Project

### A. Backend Vercel Project (Root Directory: `backend`)

| Variable Name | Required | Preview Value Guidance | Production Value Guidance | Notes |
| --- | --- | --- | --- | --- |
| `NODE_ENV` | Yes | `production` | `production` | Vercel sets this automatically; keep explicitly `production` for prod. |
| `TRUST_PROXY` | Yes | `true` | `true` | Required behind Vercel edge proxy for HTTPS detection & rate-limit IP accuracy. |
| `CORS_ORIGIN` | Yes | Exact frontend Preview origin (`https://...`) | Exact frontend Production origin (`https://...`) | Comma-separated if multiple; **no trailing slash, never `*`**. |
| `DATABASE_URL` | Yes | Neon **branch/dev pooled** URL (`-pooler`, `sslmode=require`) | Neon **production pooled** URL (`-pooler`, `sslmode=require`) | Runtime Prisma queries. Never expose to frontend. |
| `DIRECT_URL` | Yes (migrations) | Neon **branch/dev direct** URL (unpooled, `sslmode=require`) | Neon **production direct** URL (unpooled, `sslmode=require`) | Used by `prisma migrate deploy` only. |
| `JWT_ACCESS_SECRET` | Yes | Distinct random secret (≥ 32 chars; recommend 64-byte hex) | Distinct random secret (≥ 32 chars; recommend 64-byte hex) | Validated by Zod `min(32)` + `requireJwtSecret()`. Keep separate per environment. |
| `JWT_ACCESS_EXPIRES_IN` | Optional | `15m` | `15m` | Parsed in `backend/src/lib/jwt.ts`. |
| `JWT_COOKIE_NAME` | Optional | `shopsphere_session` | `shopsphere_session` | HTTP-only access JWT cookie (`path=/`). |
| `JWT_REFRESH_COOKIE_NAME` | Optional | `shopsphere_refresh` | `shopsphere_refresh` | HTTP-only opaque refresh cookie (`path=/api/v1/auth`). |
| `JWT_REFRESH_EXPIRES_DAYS` | Optional | `7` | `7` | Valid range `1..90`. |
| `PASSWORD_RESET_TOKEN_TTL_MINUTES` | Optional | `30` | `30` | Valid range `5..120`; hashed with SHA-256 in DB. |
| `COOKIE_SECURE` | Yes | `true` | `true` | Also auto-enforced `true` by `jwt.ts` when `NODE_ENV=production` or `COOKIE_SAME_SITE=none`. |
| `COOKIE_SAME_SITE` | Yes | `none` (separate `*.vercel.app` origins) | `none` (separate `*.vercel.app`) **or** `lax` (shared custom domain) | See Section 2 below. |
| `BCRYPT_SALT_ROUNDS` | Optional | `12` | `12` | Valid range `10..15`. |
| `SEED_DEMO_USERS` | Yes | `false` | `false` | Never enable demo user seeding in Production. |
| `PORT` | Local only | Omit on Vercel | Omit on Vercel | Used only by local `src/server.ts`. |

> **Note on `COOKIE_HTTP_ONLY`:** `httpOnly: true` is **hardcoded** inside `backend/src/lib/jwt.ts` (`getBaseCookieOptions()`). It is intentionally **not** exposed as an environment variable so it cannot be accidentally disabled.

### B. Frontend Vercel Project (Root Directory: `frontend`)

| Variable Name | Required | Preview Value Guidance | Production Value Guidance | Notes |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_NAME` | Optional | `ShopSphere` | `ShopSphere` | Public display name. |
| `NEXT_PUBLIC_APP_URL` | Yes | Exact frontend Preview origin (`https://...`) | Exact frontend Production origin (`https://...`) | Public metadata/origin URL. |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | `https://<backend-preview-origin>/api/v1` | `https://<backend-prod-origin>/api/v1` | **Must include `/api/v1` suffix**; no trailing slash. |

> **Security confirmed:** Zero backend secrets (`DATABASE_URL`, `DIRECT_URL`, `JWT_ACCESS_SECRET`) appear in any `NEXT_PUBLIC_*` variable or anywhere in `frontend/src/`.

---

## 2. Cookie Strategy: Separate `*.vercel.app` vs. Shared Custom Domain

| Deployment Topology | `COOKIE_SAME_SITE` | `COOKIE_SECURE` | `TRUST_PROXY` | Behavior & Trade-offs |
| --- | --- | --- | --- | --- |
| **Separate `*.vercel.app` projects** (e.g. `shop.vercel.app` + `api.vercel.app`) | `none` | `true` | `true` | `vercel.app` is on the Public Suffix List, so separate projects are **cross-site**. `SameSite=none; Secure` is required. Note: Safari/iOS and strict browsers may block third-party cookies. |
| **Shared custom-domain subdomains** (recommended, e.g. `shop.example.com` + `api.example.com`) | `lax` | `true` | `true` | Both origins share one registrable domain (**same-site**). Avoids third-party cookie blocking and provides stronger CSRF protection. |

No `domain` attribute is set on cookies (host-only cookies), which is the safest default for both topologies.

---

## 3. Silent `localhost` Fallbacks & Recommended Hardening

Inspected files: `backend/src/config/env.ts`, `backend/.env.example`, `frontend/src/lib/env.ts`, `frontend/.env.example`, `backend/src/lib/jwt.ts`.

| File | Current Behavior | Risk | Recommended Source-Code Change (Optional Before Deploy) |
| --- | --- | --- | --- |
| `frontend/src/lib/env.ts` (lines 5–8) | Falls back to `http://localhost:5000/api/v1` even in `production` if `NEXT_PUBLIC_API_BASE_URL` is unset | High if misconfigured on Vercel | Throw when `process.env.NODE_ENV === "production"` and neither `NEXT_PUBLIC_API_BASE_URL` nor `NEXT_PUBLIC_API_URL` is provided. |
| `frontend/src/lib/env.ts` (line 39) | Falls back to `http://localhost:3000` for `appUrl` | Low | Require explicit `NEXT_PUBLIC_APP_URL` in production builds. |
| `backend/src/config/env.ts` (line 23) | Defaults `CORS_ORIGIN` to `http://localhost:3000` | Medium if omitted | Keep dev default only when `NODE_ENV !== "production"`; fail fast if unset in production. |
| `backend/src/config/env.ts` (lines 24–40) | Defaults `TRUST_PROXY=false`, `COOKIE_SECURE=false`, `COOKIE_SAME_SITE=lax` | Low (`jwt.ts` already forces `secure: true` in prod/`none`) | Explicitly set `TRUST_PROXY=true`, `COOKIE_SECURE=true`, and the appropriate `COOKIE_SAME_SITE` in Vercel. |

*(No source files were edited in Phase 4.3 per audit-only scope.)*

---

## 4. Preview vs. Production Differences

- **Databases:** Always use an isolated **Neon branch/dev DB** for Preview deployments and the dedicated **Neon production DB** for Production.
- **Secrets:** Use **distinct `JWT_ACCESS_SECRET` values** for Preview vs. Production.
- **Origins:** Preview `CORS_ORIGIN` and `NEXT_PUBLIC_API_BASE_URL` must match the Preview deployment origins (never point Preview frontend at Production DB/mutations unintentionally).
- **Migrations:** Run `npm --prefix backend run prisma:migrate:deploy` against the target environment's `DIRECT_URL` **before** promoting traffic.

---

## 5. Validation Results

- **Env templates & validation logic inspected:** All 5 files verified (`backend/src/config/env.ts`, `backend/.env.example`, `frontend/src/lib/env.ts`, `frontend/.env.example`, `backend/src/lib/jwt.ts`).
- **JWT validation:** Enforces `min(32)` characters and lazy `requireJwtSecret()` check; HS256 algorithm pinned on sign and verify.
- **Database URL validation:** Strict `new URL()` check accepting `postgresql:` or `postgres:` schemes only; values are never logged.
- **Zero secrets exposed or generated**; no `.env` files tracked in Git.
- **No code changes made**; Phase 4.2 build/lint/typecheck/24-of-24 integration test results remain valid.

---

## 6. Remaining Blockers

1. **Production domain not yet finalized** — once chosen, decide between `COOKIE_SAME_SITE=none` (separate `*.vercel.app` origins) vs. `COOKIE_SAME_SITE=lax` (shared custom-domain subdomains) and set exact `CORS_ORIGIN` + `NEXT_PUBLIC_API_BASE_URL`.
2. **Enter real secrets directly in Vercel Environment Variables** (do not commit them to Git).
3. **Optional hardening:** Remove production `localhost` fallbacks in `frontend/src/lib/env.ts` and `backend/src/config/env.ts` if desired before launch.

**Stopping after Phase 4.3 audit and documentation. No deployment performed.**
