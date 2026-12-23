# ShopSphere — Phase 3.7.5: Live Checkout & Orders Integration Report

**Date:** December 22, 2026  
**Scope:** Connect customer Addresses, Checkout, Order Confirmation, Order History, and Order Details pages to the existing Express 5 + Neon PostgreSQL APIs from Phase 3.6.  
**Strict Boundaries Respected:** No database schema/migration changes, no payment gateway integration, no email integration, no Stitch redesigns, no dependency upgrades, no unrelated refactoring, and no automatic git commits/pushes.

---

## 1. Endpoints Integrated

All endpoints require `authenticate` and derive ownership strictly from HTTP-only auth cookies (`req.user.id`).

| Method & Endpoint | Purpose | Request / Query |
| --- | --- | --- |
| `GET /api/v1/addresses` | List customer's saved addresses | — |
| `POST /api/v1/addresses` | Create shipping address | `{ label?, recipientName, line1, line2?, city, state?, postalCode, countryCode, phone?, isDefault? }` |
| `PATCH /api/v1/addresses/:id` | Update saved address | Partial address fields (`countryCode` 2-letter ISO) |
| `PATCH /api/v1/addresses/:id/default` | Set default address (transactional) | — |
| `DELETE /api/v1/addresses/:id` | Delete address (blocked by server if referenced by orders) | — |
| `POST /api/v1/checkout/validate` | Server-side cart, stock, address & shipping validation | `{ shippingAddressId, deliveryMethod }` |
| `POST /api/v1/orders` | Create order atomically with idempotency | `{ shippingAddressId, deliveryMethod, paymentMethod, idempotencyKey }` + `Idempotency-Key` header |
| `GET /api/v1/orders` | Paginated customer order history | `?page=&pageSize=&status=` |
| `GET /api/v1/orders/:id` | Customer order details + snapshots | — |
| `POST /api/v1/orders/:id/cancel` | Cancel eligible order & restore stock atomically | — |

---

## 2. Files Created & Modified

### Created
- [address.service.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/services/address.service.ts) — Typed API client for all customer address CRUD and default-selection endpoints (`retryOnUnauthorized: true`).
- [order.service.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/services/order.service.ts) — Typed API client for checkout validation, idempotent order creation (`Idempotency-Key` header + body), order listing, detail lookup, and cancellation (`retryOnUnauthorized: true`).
- [order-ui.ts](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/lib/order-ui.ts) — Shared integer-cent formatting (`formatCents`), ISO date formatting, backend `ApiOrderStatus` badge metadata, honest `pending` payment status labels, cancellable-status helper, 2-letter ISO country code conversion, and `generateIdempotencyKey()`.
- [PHASE_3_7_5_CHECKOUT_ORDERS_INTEGRATION_REPORT.md](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/docs/PHASE_3_7_5_CHECKOUT_ORDERS_INTEGRATION_REPORT.md) — This report.

### Modified
- [checkout-client.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/checkout/checkout-client.tsx) — Wired multi-step checkout to live cart, saved address selection + inline address creation, server checkout validation (`POST /checkout/validate`), `codEnabled` check, honest `pending` payment disclosure (zero card/CVV collection), out-of-stock/conflict (`409`/`400`) re-sync, idempotency key persisted in `sessionStorage` per checkout signature, `retryCart()` sync on success, and redirect to `/confirmation?orderId=...`.
- [confirmation-client.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/checkout/confirmation-client.tsx) — Reads `orderId` inside `<Suspense>`, fetches live order via `orderService.getOrderById(orderId)`, renders real `orderNumber`, status, honest `pending` payment status, snapshots, and links to `/account/orders/[id]`.
- [addresses-client.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/account/addresses-client.tsx) — Connected list, add, edit, set-default, and delete actions to `addressService` with loading, error/retry, busy, and inline API error states.
- [orders-client.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/account/orders-client.tsx) — Connected paginated order history with backend status filters (`all`, `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`), loading, error/retry, and empty states.
- [order-detail-client.tsx](file:///C:/Users/selva/OneDrive/ドキュメント/Code Alpha Internship/Task 1/CodeAlpha_ShopSphere/frontend/src/components/account/order-detail-client.tsx) — Connected live order details, fulfillment timeline, immutable item/address snapshots, server-calculated totals, honest `pending` payment label, and confirmation-gated `Cancel Order` action wired to `POST /orders/:id/cancel`.

---

## 3. Security & Correctness Guarantees

- **Authentication required** for every customer address, checkout, and order operation; unauthenticated `/checkout` renders a sign-in prompt linking to `/auth/sign-in?returnTo=/checkout`.
- **Zero client-authoritative money/stock/user fields:** Frontend never sends `userId`, prices, subtotals, discounts, shipping fees, taxes, or grand totals. All figures displayed at checkout review, confirmation, and order details come strictly from backend responses (integer cents).
- **No card data collected:** Only `simulated_card` and `cod` are accepted; no card numbers, expiry dates, or CVVs exist in forms or requests.
- **Honest payment state:** UI explicitly discloses that payment status is recorded as `pending` and no real payment gateway or email delivery is connected.
- **Duplicate-order prevention:** Uses a synchronous ref lock plus a stable `idempotencyKey` (sent in both request body and `Idempotency-Key` header) stored in `sessionStorage` keyed to `(cartSignature, addressId, deliveryMethod, paymentMethod)`. Cleared only after order creation succeeds.
- **Out-of-stock & price-change handling:** On HTTP `409` or `400` during order creation, `checkout-client.tsx` displays the server error message and automatically refreshes both the cart and server checkout validation summary.

---

## 4. Verification Results

| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| Frontend Typecheck | `npm run typecheck:frontend` | **PASSED** (`0`) | `next typegen && tsc --noEmit` |
| Frontend ESLint | `npm run lint:frontend` | **PASSED** (`0`) | Clean (zero hook/effect warnings) |
| Frontend Build | `npm run build:frontend` | **PASSED** (`0`) | Next.js `16.5.3` Turbopack — 28/28 routes |
| Backend Typecheck | `npm run typecheck:backend` | **PASSED** (`0`) | `tsc -p tsconfig.json --noEmit` |
| Backend ESLint | `npm run lint:backend` | **PASSED** (`0`) | Clean |
| Backend Build | `npm run build:backend` | **PASSED** (`0`) | `tsc -p tsconfig.json` |
| Live Browser E2E QA | Checkout / Confirmation / Addresses / Orders / Cancel | **NOT TESTED** | Frontend (`:3000`) & backend (`:5000`) were unavailable earlier in this session; skipped to avoid unnecessary troubleshooting cost. |

---

## 5. Known Limitations & Pending Work

- **Backend Integration Tests:** Existing Phase 3.6 backend test suite was not re-run because zero backend files were modified.
- **Live Browser QA:** Run once both dev servers are started to verify full customer flow end-to-end (create address → validate checkout → place order with idempotency → confirmation → order history → cancel order & stock restore).
- **Dashboard Summary (`dashboard-client.tsx`):** Untouched in Phase 3.7.5 to keep scope minimal; recent orders on `/account` can be switched to live `orderService.listOrders()` in a future phase if desired.
- **Promo Codes:** Backend checkout currently does not apply coupons (`discountCents: 0` unless added in a separate backend phase); checkout uses server-returned totals only.
- **Stopping after Phase 3.7.5** and awaiting approval before Phase 3.7.6.
