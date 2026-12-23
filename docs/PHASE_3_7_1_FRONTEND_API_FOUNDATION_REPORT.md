# ShopSphere — Phase 3.7.1 Frontend API Integration Foundation Report

**Status:** Complete & Verified  
**Scope:** Reusable frontend API architecture, `NEXT_PUBLIC_API_BASE_URL` env validation, centralized `apiClient` with HTTP-only cookie + single-flight refresh support, typed backend contracts (`src/types/api.ts`), error model, loading/error/empty UI utilities, `useAsyncRequest` hook, and live CORS/health connectivity verification. *(No business pages wired yet; existing mock data and `localStorage` providers remain intact.)*

---

## 1. Repository Audit Summary

- Existing [api-client.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/src/lib/api-client.ts) provided a minimal `apiFetch` wrapper with `credentials: "include"`.
- Existing [env.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/src/lib/env.ts) used `NEXT_PUBLIC_API_URL` (retained as backward-compatible alias alongside `NEXT_PUBLIC_API_BASE_URL`).
- Backend `cors()` in `backend/src/app.ts` already allows explicit `CORS_ORIGIN` (`http://localhost:3000`) with `credentials: true` — no wildcard origins used, no cookie security weakened.

---

## 2. Environment Configuration

- [frontend/.env.example](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/.env.example) updated with `NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1`.
- [frontend/src/lib/env.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/src/lib/env.ts):
  - Reads `NEXT_PUBLIC_API_BASE_URL` (falls back to `NEXT_PUBLIC_API_URL`, then development default `http://localhost:5000/api/v1`).
  - Validates URL structure (`http://` or `https://` only) and trims trailing slashes.
  - Exports both `publicEnv.apiBaseUrl` and backward-compatible `publicEnv.apiUrl`.
- **Production requirement:** Set `NEXT_PUBLIC_API_BASE_URL` to your HTTPS Express backend origin (e.g. `https://api.yourdomain.com/api/v1`) and ensure backend `CORS_ORIGIN` explicitly lists your HTTPS frontend origin.

---

## 3. Centralized API Client & Auth Cookie Strategy

Upgraded [frontend/src/lib/api-client.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/src/lib/api-client.ts):
- **Methods:** `apiFetch<T>()` plus `apiClient.get/post/patch/put/delete` and `checkBackendHealth()`.
- **Cookies:** Always sends `credentials: "include"`. Never reads HTTP-only cookies from JavaScript and never stores access/refresh tokens in `localStorage`.
- **Single-flight refresh coordinator:** `refreshAuthSession()` deduplicates concurrent `POST /auth/refresh` calls using a shared in-flight promise. Opt-in via `retryOnUnauthorized: true`, skipped on `/auth/*` routes, and strictly guarded by `hasRetried` so infinite retry loops are impossible.
- **Query serialization:** `query` option builds URL query strings skipping `undefined`/`null`/`""`.
- **Timeouts & cancellation:** Merges caller `AbortSignal` with configurable `timeoutMs` (default `15_000 ms`, `5_000 ms` on `/health`).
- **Safe parsing:** Handles `204/205` empty responses, malformed JSON, and non-JSON error pages safely.

---

## 4. Typed Error Model

`ApiError` includes:
- `status` (`0` for network/timeout/abort, else HTTP status code)
- `code` (`BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `SERVER_ERROR`, `NETWORK_ERROR`, `TIMEOUT`, `ABORTED`, `UNKNOWN`)
- `fieldErrors?: Record<string, string[]>` (extracted safely from backend Zod `details`)
- User-friendly fallback messages for `400`, `401`, `403`, `404`, `409`, `429`, `500+`, network failure, and timeout — never exposing stack traces or raw server payloads on `5xx`.

---

## 5. Typed API Contracts & Reusable UI Utilities

- [frontend/src/types/api.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/src/types/api.ts) — Zero-`any` contracts matching backend Phases 3.2–3.6 exactly: `ApiHealthResponse`, `ApiUser`, `ApiAuthResponse`, `ApiCategory`, `ApiProduct`, `ApiPagination`, `ApiCart`, `ApiWishlist`, `ApiAddress`, `ApiCheckoutSummary`, `ApiOrder`, and `ApiAdmin*` types.
- [frontend/src/components/ui/async-feedback.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/src/components/ui/async-feedback.tsx) — Accessible `LoadingState`, `ErrorState` (with optional `onRetry`), and `EmptyState` components exported via [ui/index.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/src/components/ui/index.ts).
- [frontend/src/lib/use-async-request.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code%20Alpha%20Internship/Task%201/CodeAlpha_ShopSphere/frontend/src/lib/use-async-request.ts) — Race-safe, abortable `useAsyncRequest()` hook exposing `execute()`, `retry()`, and `reset()`.

---

## 6. Usage Examples

```ts
import { apiClient, checkBackendHealth, getApiErrorMessage } from "@/lib/api-client";
import type { ApiProductListResponse } from "@/types/api";

// Health check
const health = await checkBackendHealth();
// -> { status: "ok", databaseConnected: true, ... }

// Typed catalog query
try {
  const data = await apiClient.get<ApiProductListResponse>("/products", {
    query: { category: "electronics", sort: "price_asc", page: 1, pageSize: 12 },
  });
} catch (error) {
  console.error(getApiErrorMessage(error));
}

// Authenticated mutation with opt-in single-flight refresh retry
await apiClient.post("/cart/items", { productId: "...", quantity: 1 }, {
  retryOnUnauthorized: true,
});
```

---

## 7. Verification Summary

- Frontend & backend typecheck, ESLint, production builds, and live CORS/health check recorded in the Phase 3.7.1 execution summary.
- No existing pages, design tokens, mock data, or `localStorage` providers were modified or removed.
- No database schema/migration changes made; Prisma pinned at `6.19.3`; no automatic commit created.
