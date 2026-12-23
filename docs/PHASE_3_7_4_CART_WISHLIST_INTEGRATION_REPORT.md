# ShopSphere — Phase 3.7.4: Live Cart & Wishlist Integration Report

**Date:** December 22, 2026  
**Scope:** Connect customer Cart & Wishlist UI to the live Express 5 + Neon PostgreSQL APIs built in Phase 3.5, replacing the `localStorage`-backed cart/wishlist source of truth in `StorefrontProvider`.  
**Strict Boundaries Respected:** No checkout/order integration, no auth/RBAC changes, no DB schema/migration changes, no Stitch redesigns, no dependency upgrades, and no automatic git commits.

---

## 1. Initial Audit Findings

### Existing Frontend State (Before Phase 3.7.4)
- `StorefrontProvider` (`frontend/src/components/storefront/storefront-provider.tsx`) stored cart items, cart count, and wishlist IDs in `localStorage` (`shopsphere_cart_items`, `shopsphere_cart_count`, `shopsphere_wishlist_ids`) initialized with 2 hardcoded `DEFAULT_CART_ITEMS`.
- `ProductCard` and `ProductBuyBox` fired synchronous `addToCart(...)` and `toggleWishlist(...)` calls with immediate optimistic checkmarks.
- `CartClient` (`frontend/src/components/cart/cart-client.tsx`) rendered `localStorage` items with no authentication gate, loading state, error/retry UI, or server stock warnings.
- `DashboardClient` (`frontend/src/components/account/dashboard-client.tsx`) filtered local mock `CATALOGUE_PRODUCTS` by `wishlistIds` instead of rendering live server-backed wishlist records.

### Existing API Foundation & Backend Endpoints
- `frontend/src/types/api.ts` already defined exact TypeScript contracts matching the backend 1:1 (`ApiCart`, `ApiCartItem`, `ApiCartResponse`, `ApiAddCartItemRequest`, `ApiUpdateCartItemRequest`, `ApiWishlist`, `ApiWishlistItem`, `ApiWishlistResponse`, `ApiAddWishlistItemRequest`).
- All backend cart and wishlist endpoints require `authenticate` and derive ownership strictly from `req.user.id`:

| Method & Endpoint | Request Body | Response | Notes |
| --- | --- | --- | --- |
| `GET /api/v1/cart` | — | `200 { cart: ApiCart }` | Server-calculated `itemCount`, `subtotalCents`, `hasAvailabilityIssues`, stock warnings |
| `POST /api/v1/cart/items` | `{ productId, quantity?, selectedColor?, selectedSize? }` | `200 { cart: ApiCart }` | Normalizes variants, merges identical items, enforces shared product stock |
| `PATCH /api/v1/cart/items/:id` | `{ quantity }` | `200 { cart: ApiCart }` | Scoped to `req.user.id`; `404` if not owned |
| `DELETE /api/v1/cart/items/:id` | — | `200 { cart: ApiCart }` | Scoped to `req.user.id`; `404` if not owned |
| `DELETE /api/v1/cart` | — | `200 { cart: ApiCart }` | Clears only authenticated user's cart |
| `GET /api/v1/wishlist` | — | `200 { wishlist: ApiWishlist }` | Returns live product metadata & availability |
| `POST /api/v1/wishlist/items` | `{ productId }` | `201 { wishlist: ApiWishlist }` | `409` on duplicate entry |
| `DELETE /api/v1/wishlist/items/:productId` | — | `200 { wishlist: ApiWishlist }` | Scoped to `req.user.id`; `404` if missing |
| `DELETE /api/v1/wishlist` | — | `200 { wishlist: ApiWishlist }` | Clears only authenticated user's wishlist |

---

## 2. Files Created & Modified

### Created
- [cart.service.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/services/cart.service.ts) — Typed API service (`getCart`, `addCartItem`, `updateCartItem`, `removeCartItem`, `clearCart`) using centralized `apiClient` with `retryOnUnauthorized: true`.
- [wishlist.service.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/services/wishlist.service.ts) — Typed API service (`getWishlist`, `addWishlistItem`, `removeWishlistItem`, `clearWishlist`) using centralized `apiClient` with `retryOnUnauthorized: true`.
- [PHASE_3_7_4_CART_WISHLIST_INTEGRATION_REPORT.md](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/docs/PHASE_3_7_4_CART_WISHLIST_INTEGRATION_REPORT.md) — This report.

### Modified
- [storefront-provider.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/storefront/storefront-provider.tsx) — Replaced `localStorage`-based cart/wishlist state with authenticated API-backed state keyed strictly by `user.id`.
- [cart-client.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/cart/cart-client.tsx) — Added unauthenticated sign-in prompt, `LoadingState`, retryable `ErrorState`, availability warning banner/badges, and per-item busy states for async mutations.
- [product-card.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/storefront/product-card.tsx) — Awaits `addToCart(...)` before showing `"Added"` state and disables buttons while that product's mutation is in flight.
- [product-buy-box.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/product/product-buy-box.tsx) — Awaits `addToCart(...)` before showing `"Added to Bag"` state and shows `"Adding..."` / disabled states during in-flight mutations.
- [dashboard-client.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/account/dashboard-client.tsx) — Replaced mock `CATALOGUE_PRODUCTS` filtering with live `wishlistItems` from PostgreSQL, including loading/error/retry states, inactive/out-of-stock handling, and inline remove button.

---

## 3. Architecture & State Design

- **Auth-Scoped State (`userId` Guard):** `StorefrontProvider` reads `user`, `isAuthenticated`, and `isLoading` from `useAuth()`. Cart and wishlist snapshots are tagged with `userId`. Derived context values (`cartItems`, `cartCount`, `cartSubtotal`, `wishlistItems`, `wishlistIds`) return empty arrays/`0` immediately whenever `activeUserId` is `null` or differs from the cached state's `userId` — preventing previous-account data flashes on logout or account switches without triggering React 19 `set-state-in-effect` warnings.
- **No `localStorage` Fallback for Cart/Wishlist:** Removed `DEFAULT_CART_ITEMS`, `shopsphere_cart_items`, `shopsphere_cart_count`, and `shopsphere_wishlist_ids`. Only `shopsphere_applied_coupon` and `shopsphere_last_demo_order` remain in `localStorage` to avoid breaking Phase 2.5 demo checkout/confirmation pages until Phase 3.7.5.
- **Server-Authoritative Pricing & Stock:** All line prices (`unitPriceCents / 100`), line subtotals (`lineSubtotalCents / 100`), cart subtotal (`subtotalCents / 100`), `itemCount`, `maxQuantity`, `isAvailable`, and `stockWarning` come strictly from backend API responses. `key` maps directly to the database `CartItem.id`.
- **In-Flight Duplicate Guard & Abort Handling:** Concurrent requests for the same cart line/product or wishlist item are blocked via `Set` refs (`inFlightCartRef`, `inFlightWishlistRef`). Initial fetches use `AbortController` and ignore stale responses if `activeUserIdRef.current !== requestUserId`.
- **Honest Unauthenticated UX:** When signed out, `addToCart` and `toggleWishlist` show a clear toast (`"Please sign in to save items to your bag."` / `"Please sign in to save items to your wishlist."`) and `/cart` renders a sign-in card linking to `/auth/sign-in?returnTo=/cart`.
- **Single-Flight Refresh Integration:** All service calls pass `retryOnUnauthorized: true`, reusing `api-client.ts`'s existing single-flight `refreshAuthSession()` coordinator. A `401` on initial load leaves cart/wishlist empty with no redirect loop.

---

## 4. Security Verification

Static audit (`Select-String`) over `cart.service.ts`, `wishlist.service.ts`, `storefront-provider.tsx`, and `cart-client.tsx` verified:
- **0** references to `shopsphere_cart_items`, `shopsphere_cart_count`, `shopsphere_wishlist_ids`, or `DEFAULT_CART_ITEMS`.
- **0** references to `accessToken` or `refreshToken` in browser storage.
- **0** client-supplied `userId`, `unitPrice`, `subtotal`, `total`, or `stock` fields sent in cart/wishlist API payloads.
- All remaining `localStorage` accesses in `storefront-provider.tsx` are strictly limited to `COUPON_STORAGE_KEY` and `DEMO_ORDER_STORAGE_KEY` (demo checkout/confirmation compatibility).

---

## 5. Build, Lint & Typecheck Results

| Check | Command | Exit Code | Notes |
| --- | --- | --- | --- |
| Frontend Typecheck | `npm run typecheck:frontend` | `0` | `next typegen && tsc --noEmit` passed |
| Frontend ESLint | `npm run lint:frontend` | `0` | Clean (no `set-state-in-effect` or hook warnings) |
| Frontend Build | `npm run build:frontend` | `0` | Next.js `16.5.3` Turbopack — 28/28 routes built |
| Backend Typecheck | `npm run typecheck:backend` | `0` | `tsc -p tsconfig.json --noEmit` passed |
| Backend ESLint | `npm run lint:backend` | `0` | Clean |
| Backend Build | `npm run build:backend` | `0` | `tsc -p tsconfig.json` passed |

---

## 6. Proposed Guest Cart Migration (Documented Only — Not Implemented)

Per Phase 3.7.4 boundaries, guest cart migration was **not** implemented. If approved in a future phase, the recommended approach is:
1. Store only minimal guest intent `{ productId, quantity, selectedColor, selectedSize }[]` in a dedicated key (never prices or totals).
2. On successful login/registration, display a confirmation banner or automatically replay `POST /api/v1/cart/items` sequentially for each guest item using server-side stock validation.
3. Clear the guest key only after all merge calls finish, and report any items capped or skipped due to out-of-stock/inactive status.

---

## 7. Known Limitations & Pending Work

- **Checkout & Orders (Phase 3.7.5):** `/checkout` and `/confirmation` still use the Phase 2.5 demo flow (`saveDemoOrder` no longer clears the live DB cart, preventing accidental data loss during demo preview). Demo promo codes (`SAVE10`, `WELCOME15`) and flat shipping remain clearly labelled as demo estimates in `/cart`.
- **Dedicated `/wishlist` Route:** Wishlist items are displayed in `/account#wishlist` (`DashboardClient`) and synchronized across `SiteHeader`, `ProductCard`, `ProductBuyBox`, and `CartClient` ("Save for later").
- **Manual Live Browser QA:** Live end-to-end authenticated browser testing (multi-account isolation, refresh persistence, variant merging, stock limit enforcement, and `1440×900` / `390×844` visual checks) should be performed against running frontend + backend servers connected to Neon before Phase 3.7.5.

---

## 8. Final Quick QA Summary (2026-12-22)

No code changes were made after the verified build/lint/typecheck runs in Section 5, so those checks were not repeated.

| # | Test | Status | Notes |
| --- | --- | --- | --- |
| 1 | Frontend (`:3000`) & backend (`:5000`) running | **FAILED (Not Running)** | Both returned `Unable to connect to the remote server` during this pass. |
| 2 | Login and add one product to cart | **NOT TESTED** | Blocked because frontend/backend servers were not running. |
| 3 | Refresh and verify cart persistence | **NOT TESTED** | Blocked because servers were not running. |
| 4 | Add one product to wishlist and verify persistence | **NOT TESTED** | Blocked because servers were not running. |
| 5 | Change cart quantity and remove an item | **NOT TESTED** | Blocked because servers were not running. |
| 6 | Logout and verify user-specific state is cleared | **NOT TESTED** | Blocked because servers were not running. |
| 7 | Check unauthenticated access handling | **NOT TESTED** | Blocked because servers were not running. |
| 8 | Verify no cart/wishlist tokens or data in `localStorage` | **PASSED (Static)** | Verified via `Select-String`: 0 references to `shopsphere_cart_items`, `shopsphere_cart_count`, `shopsphere_wishlist_ids`, `DEFAULT_CART_ITEMS`, `accessToken`, or `refreshToken`. Only `COUPON_STORAGE_KEY` and `DEMO_ORDER_STORAGE_KEY` remain for demo checkout compatibility. |
| 9 | Frontend typecheck & lint | **PASSED** | Reused valid prior results (`typecheck:frontend` = `0`, `lint:frontend` = `0`; no edits since). |
| 10 | Frontend production build | **PASSED** | Reused valid prior result (`build:frontend` = `0`, Next.js `16.5.3` Turbopack, 28/28 routes; no edits since). |

**Critical Bugs Found:** None in static/build checks. Live runtime/browser QA remains pending once both dev servers are started.
