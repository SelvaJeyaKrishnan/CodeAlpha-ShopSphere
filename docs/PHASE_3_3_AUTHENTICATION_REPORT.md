# ShopSphere — Phase 3.3 Authentication & RBAC Report

**Status:** Complete & Verified  
**Scope:** Backend authentication, refresh-session rotation with reuse detection, RBAC middleware, password recovery, rate limiting, and live Neon PostgreSQL integration testing. *(No product/cart/order APIs, no frontend integration, Prisma pinned at `6.19.3`.)*

---

## 1. Architecture Summary

Layered Express 5 + TypeScript + Prisma architecture reusing existing backend utilities:

- **Validation layer:** `backend/src/schemas/auth.schemas.ts` (Zod v4 schemas; strict field allowlisting strips client-injected `role`/`isActive`).
- **Service layer:** `backend/src/services/auth.service.ts` (registration, login, refresh rotation & reuse detection, logout, current-user fetch, password recovery).
- **Crypto / token layer:**
  - `backend/src/lib/jwt.ts` (short-lived HS256 JWT access tokens + HTTP-only cookie helpers).
  - `backend/src/lib/tokens.ts` (cryptographically secure opaque tokens, SHA-256 hashing, session `familyId` generation).
  - `backend/src/lib/password.ts` (`bcrypt` password hashing/verification).
- **Mailer abstraction:** `backend/src/lib/auth-mailer.ts` (honest no-op default when no email provider is configured; never prints raw tokens or claims an email was sent; injectable for tests/future SMTP/Resend/SES).
- **Middleware layer:**
  - `backend/src/middleware/auth.ts` (`authenticate`, `optionalAuthenticate`, `requireRole`, `requireAdmin`).
  - `backend/src/middleware/rate-limit.ts` (zero-dependency fixed-window IP rate limiter with `Retry-After` and `X-RateLimit-*` headers).
  - `backend/src/middleware/error-handler.ts` (maps `HttpError`, `ZodError`, malformed JSON `SyntaxError`, and Prisma `P2002`/`P2025`/`P2003` cleanly without leaking stack traces).
- **Routes:** `backend/src/routes/auth.ts` mounted at `/api/v1/auth` via `backend/src/routes/index.ts`.

---

## 2. Implemented Endpoints

| Method | Path | Auth / Role | Rate Limit (per IP / 15 min) | Purpose |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | 15 | Register customer (`role: customer` enforced), set cookies, return `201` |
| `POST` | `/api/v1/auth/login` | Public | 10 | Verify credentials via bcrypt, generic `401` on failure, set cookies |
| `POST` | `/api/v1/auth/logout` | Public | — | Revoke refresh-session family & clear both auth cookies |
| `POST` | `/api/v1/auth/refresh` | Refresh Cookie | 30 | Rotate opaque refresh token, detect reuse, issue fresh cookies |
| `GET` | `/api/v1/auth/me` | `authenticate` | — | Return safe current user (`id`, `name`, `fullName`, `email`, `phone`, `role`, `createdAt`) |
| `POST` | `/api/v1/auth/forgot-password` | Public | 5 | Generic `200` (anti-enumeration), create hashed one-time reset token |
| `POST` | `/api/v1/auth/reset-password` | Public | 10 | Atomically consume valid token, update passwordHash, revoke all refresh sessions |
| `GET` | `/api/v1/auth/protected/customer` | `customer`, `store_admin`, `ops_manager` | — | Lightweight RBAC proof endpoint |
| `GET` | `/api/v1/auth/protected/admin` | `store_admin`, `ops_manager` | — | Lightweight RBAC proof endpoint (`403` for `customer`, `401` unauthenticated) |

---

## 3. Additive Database Migration

- **Existing migration preserved untouched:** `20261222123937_init_shopsphere_schema`
- **New additive migration:** `20261222124443_add_refresh_sessions`
- **Reason:** Support server-side opaque refresh-token persistence, rotation, revocation on logout/password reset, and session-family reuse detection without storing raw tokens.
- **Model added (`refresh_sessions`):** `id`, `userId` (`ON DELETE CASCADE`), `familyId`, `tokenHash` (`@unique`), `expiresAt`, `revokedAt?`, `replacedByTokenHash?`, `createdAt`. Indexed on `[userId]`, `[familyId]`, and `[expiresAt]`.

---

## 4. Authentication Flow, Cookies & Token Strategy

1. **Access token:** Short-lived (`JWT_ACCESS_EXPIRES_IN=15m`) HS256 JWT stored in HTTP-only cookie `shopsphere_session` (`Path=/`, `SameSite=lax`, `Secure` forced in production or when `SameSite=none`).
2. **Refresh token:** 48-byte cryptographically random opaque token stored in HTTP-only cookie `shopsphere_refresh` scoped to `Path=/api/v1/auth` (least-privilege exposure). Only its **SHA-256 hash** (`tokenHash`) is persisted in `refresh_sessions`.
3. **Rotation & reuse detection:** `POST /api/v1/auth/refresh` atomically marks the current token `revokedAt = now` (`replacedByTokenHash = nextHash`) and creates a new token in the same `familyId`. If any already-revoked token is replayed (or races concurrently), **all active sessions in that `familyId` are revoked immediately**.
4. **Database-backed `authenticate`:** Verifies JWT signature (`algorithms: ["HS256"]`), expiration, and role enum validity, then fetches the current user (`id`, `email`, `fullName`, `role`, `isActive`) from PostgreSQL. Deleted or disabled users are rejected with `401`, and role changes take effect immediately.

---

## 5. Role-Based Access Control (RBAC)

Preserves existing Phase 3.2 `UserRole` enum values without modifying the initial migration:
- `customer` — Default assigned unconditionally on `POST /api/v1/auth/register`. Cannot access admin endpoints (`403 Forbidden`).
- `store_admin` / `ops_manager` — Admin-tier roles permitted on `requireAdmin` routes (`ADMIN_ROLES`).
- Self-registration never accepts a role parameter; unknown fields are stripped by Zod. No admin registration endpoint exists.

---

## 6. Password Recovery Design

- **Anti-enumeration:** `POST /api/v1/auth/forgot-password` returns the same generic `200` message regardless of whether an account exists, and reports `emailDeliveryConfigured: false` honestly.
- **Storage & expiry:** 32-byte random token, stored solely as SHA-256 `tokenHash` in `password_reset_tokens` with configurable `PASSWORD_RESET_TOKEN_TTL_MINUTES` (default `30`).
- **One-time use & session invalidation:** `POST /api/v1/auth/reset-password` atomically claims the token (`usedAt IS NULL AND expiresAt > now`), replaces `passwordHash` with a new `bcrypt` hash, marks all remaining unused reset tokens for that user used, revokes **all active `refresh_sessions`**, and clears auth cookies.
- **Email delivery status:** No SMTP/transactional email provider is installed or configured. Default `noopMailer` never claims an email was sent and never logs raw reset tokens.

---

## 7. Security Measures

- Strict Zod v4 validation with field-level `400` responses (no raw bodies or secrets echoed).
- Independent per-IP sliding/fixed-window rate limiters for register, login, refresh, forgot-password, and reset-password (`429` + `Retry-After`).
- `helmet()` security headers, `cors()` with explicit `CORS_ORIGIN` allowlist and `credentials: true`, `express.json({ limit: "1mb" })`, optional `TRUST_PROXY=true` support.
- Dummy `bcrypt.compare` on unknown-email logins to mitigate basic timing side-channels.
- Generic `401` messages on failed login (wrong password, unknown email, disabled account).
- No stack traces, credentials, or raw tokens in logs or API responses.

---

## 8. Verification & Test Results

Executed against live Neon PostgreSQL (`neondb`, PostgreSQL `18.7`):

- `npm --prefix backend run prisma:validate` — **Passed** (`exit 0`)
- `npm --prefix backend run prisma:status` — **Passed** (`2 migrations found — Database schema is up to date!`)
- `npm run typecheck:backend` — **Passed** (`exit 0`)
- `npm run lint:backend` — **Passed** (`exit 0`, covers `src/**/*.ts`, `prisma/**/*.ts`, `tests/**/*.ts`)
- `npm run build:backend` — **Passed** (`exit 0`)
- `npm --prefix backend test` (`tests/auth.integration.test.ts`) — **9/9 Passed** (`fail 0`, `exit 0`):
  1. Rejects invalid email, weak password, missing required fields (`400`)
  2. Registers customer, normalizes email, strips `role`/`isActive` injection, verifies `HttpOnly` & cookie `Path` attributes (`201`)
  3. Rejects duplicate email (`409`)
  4. Login success (`200`), wrong password (`401`), unknown email (`401` identical error), disabled account (`401` identical error)
  5. `/auth/me` valid (`200`, omits `passwordHash`), missing (`401`), malformed (`401`), expired (`401`), deleted user (`401`)
  6. Refresh token rotation (`200`), replay reuse detection revoking session family (`401`), logout revocation (`401`)
  7. RBAC: customer → customer route (`200`), customer → admin route (`403`), unauthenticated → admin route (`401`), `store_admin` → admin route (`200`)
  8. Password recovery: unknown & known email identical `200`, only SHA-256 hash stored, invalid token (`400`), expired token (`400`), valid reset (`200`), reused token (`400`), pre-reset refresh session revoked (`401`), old password rejected (`401`), new password accepted (`200`)
  9. Rate limiting on password recovery (`429` + `Retry-After`)
- **Post-test seed integrity check:** `storeSettings: 1`, `categories: 6`, `products: 14`, `pro-court-leather-ball` `stockQuantity: 0`, `users: 0`, `refreshSessions: 0`, `resetTokens: 0`.
- **Git safety:** `backend/.env` and `frontend/.env.local` confirmed ignored; no automatic commit created.

---

## 9. Environment Variables

Added optional variables to `backend/.env.example`:
- `TRUST_PROXY=false`
- `JWT_REFRESH_COOKIE_NAME=shopsphere_refresh`
- `JWT_REFRESH_EXPIRES_DAYS=7`
- `PASSWORD_RESET_TOKEN_TTL_MINUTES=30`

*(Existing `DATABASE_URL`, `DIRECT_URL`, `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_COOKIE_NAME`, `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `BCRYPT_SALT_ROUNDS`, `CORS_ORIGIN` remain required/supported.)*

---

## 10. Remaining Limitations

- **In-memory rate limiter:** Suitable for single-instance dev/small deployments; replace store with Redis before multi-instance horizontal scaling.
- **No transactional email provider configured:** Password reset emails are not delivered until an SMTP/Resend/SES adapter is wired into `setPasswordResetMailer(...)`.
- **CSRF defense:** Relies on `SameSite=lax` + credentialed CORS allowlist. If deploying cross-origin with `SameSite=none`, add explicit CSRF token protection.
- **Prisma `6.19.3` deprecation notice:** `package.json#prisma` remains safe on Prisma 6 and will be migrated to `prisma.config.ts` only during an intentional Prisma 7 upgrade.
- **No frontend wiring or catalog/order APIs yet** (deferred to Phase 3.4+ as instructed).
