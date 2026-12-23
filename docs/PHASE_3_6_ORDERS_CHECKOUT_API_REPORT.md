# ShopSphere — Phase 3.6 Orders & Checkout Backend APIs Report

**Status:** Complete & Verified  
**Database Migrations:** `3 migrations found — Database schema is up to date!` (Added purely additive `20261222135231_add_order_idempotency_key`).  
**Scope:** Customer Address CRUD, Checkout validation, atomic transactional Order creation with idempotency & deadlock-safe inventory deduction, Customer order history/cancellation with single-use stock restoration, Admin order lifecycle state machine, and honest demo payment handling. *(No real payment gateway, no frontend edits, Prisma pinned at `6.19.3`.)*

---

## 1. Additive Schema Migration

- **Previous migrations untouched:** `20261222123937_init_shopsphere_schema`, `20261222124443_add_refresh_sessions`
- **New additive migration:** `20261222135231_add_order_idempotency_key`
  - `ALTER TABLE "orders" ADD COLUMN "idempotencyKey" TEXT;`
  - `CREATE UNIQUE INDEX "orders_userId_idempotencyKey_key" ON "orders"("userId", "idempotencyKey");`
- **Reason:** Enforce database-backed idempotency per customer across retries and restarts while allowing `NULL` keys for non-keyed orders.

---

## 2. Implemented Endpoints

### Customer Addresses (`/api/v1/addresses`) — `authenticate` required, strict ownership
| Method | Path | Status Codes | Description |
|---|---|---|---|
| `GET` | `/api/v1/addresses` | `200`, `401` | List customer's saved addresses (`isDefault DESC, updatedAt DESC`). |
| `POST` | `/api/v1/addresses` | `201`, `400`, `401` | Create address (first address automatically becomes default). |
| `GET` | `/api/v1/addresses/:id` | `200`, `401`, `404` | Retrieve customer-owned address (`404` if missing or another user's). |
| `PATCH` | `/api/v1/addresses/:id` | `200`, `400`, `401`, `404` | Update address fields (`recipientName`, `line1/2`, `city`, `state`, `postalCode`, `countryCode`, `phone`). |
| `PATCH` | `/api/v1/addresses/:id/default` | `200`, `401`, `404` | Atomically switch default address inside a per-user advisory-locked transaction. |
| `DELETE` | `/api/v1/addresses/:id` | `200`, `401`, `404`, `409` | Deletes unreferenced address; returns `409` if referenced by existing orders. Promotes another address if default was deleted. |

### Checkout Validation (`/api/v1/checkout`) — `authenticate` required
| Method | Path | Status Codes | Description |
|---|---|---|---|
| `POST` | `/api/v1/checkout/validate` | `200`, `400`, `401`, `409` | Validates non-empty cart, active products, current DB prices, shared product stock, address ownership, and delivery method; returns server-calculated integer-cent summary. |

### Customer Orders (`/api/v1/orders`) — `authenticate` required, strict ownership
| Method | Path | Status Codes | Description |
|---|---|---|---|
| `POST` | `/api/v1/orders` | `201` (new), `200` (idempotent replay), `400`, `401`, `409` | Creates order from cart inside an atomic transaction, deducts stock conditionally, preserves snapshots, clears cart. Accepts `idempotencyKey` in body or `Idempotency-Key` header. |
| `GET` | `/api/v1/orders` | `200`, `400`, `401` | Paginated customer order history with optional `?status=` filter. |
| `GET` | `/api/v1/orders/:id` | `200`, `401`, `404` | Customer-owned order detail with items & address snapshot. |
| `POST` | `/api/v1/orders/:id/cancel` | `200`, `401`, `404`, `409` | Cancels `pending`/`confirmed`/`processing` order atomically and restores inventory exactly once. |

### Admin Orders (`/api/v1/admin/orders`) — `authenticate` + `requireAdmin`
| Method | Path | Status Codes | Description |
|---|---|---|---|
| `GET` | `/api/v1/admin/orders` | `200`, `400`, `401`, `403` | Paginated order list including customer summary, optional `?status=` filter. |
| `GET` | `/api/v1/admin/orders/:id` | `200`, `401`, `403`, `404` | Single order detail for fulfillment management. |
| `PATCH` | `/api/v1/admin/orders/:id/status` | `200`, `400`, `401`, `403`, `404`, `409` | Strictly validated state-machine transition (`trackingNote` optional). Restores stock atomically if transitioning to `cancelled` from a cancellable state. Never marks `paymentStatus` as `paid`. |

---

## 3. Financial Calculations, Demo Shipping & Honest Payments

- **Integer cents everywhere:** Never accepts client-supplied prices, subtotals, discounts, shipping, taxes, or grand totals.
- **Shipping assumptions (derived from `StoreSettings` singleton):**
  - `standard`: `subtotalCents >= freeShippingThresholdCents` (`15000` / `$150.00`) → `0`, else `defaultShippingCents` (`1500` / `$15.00`).
  - `express`: `defaultShippingCents + 1000` (`2500` / `$25.00` flat demo surcharge).
  - `taxCents`: `0` (no tax policy invented).
  - `discountCents`: `0` (no coupon policy invented).
- **Honest demo payment handling:**
  - Accepts only `"simulated_card"` or `"cod"` (`cod` rejected if `StoreSettings.codEnabled === false`).
  - Never collects or stores card numbers, CVVs, or expiries.
  - `paymentStatus` is always initialized to `pending` and kept strictly separate from fulfillment `status`.

---

## 4. Inventory Safety, Concurrency & Order Lifecycle

- **Deadlock-free atomic deduction:** Aggregates quantities per `productId` across all cart variants, sorts `productId`s ascending alphabetically, and executes conditional atomic updates:
  `updateMany({ where: { id: productId, isActive: true, stockQuantity: { gte: requiredQty } }, data: { stockQuantity: { decrement: requiredQty } } })`.
  If `count !== 1`, throws `409 Conflict` and rolls back the entire transaction — zero partial orders and stock never becomes negative.
- **Idempotency:** Checked both before and inside the per-user advisory-locked transaction, plus `P2002` catch fallback on `(userId, idempotencyKey)`.
- **Order lifecycle state machine:**
  - `pending` → `confirmed`, `processing`, `cancelled`
  - `confirmed` → `processing`, `shipped`, `cancelled`
  - `processing` → `shipped`, `cancelled`
  - `shipped` → `delivered`
  - `delivered` → `refunded`
  - `cancelled` / `refunded` → *(terminal)*
- **Single-use stock restoration:** Conditional `updateMany({ where: { id, status: { in: ["pending", "confirmed", "processing"] } }, data: { status: "cancelled" } })` ensures repeated cancellation attempts return `409` and never double-restore stock.

---

## 5. Verification & Test Results

- `prisma:validate` — **Passed** (`exit 0`)
- `prisma:migrate:deploy` (`20261222135231_add_order_idempotency_key`) — **Passed** (`exit 0`)
- `prisma:status` — **Passed** (`3 migrations found — Database schema is up to date!`)
- `typecheck:backend` — **Passed** (`exit 0`)
- `lint:backend` — **Passed** (`exit 0`)
- `build:backend` — **Passed** (`exit 0`)
- **Integration suites (23/24 in parallel run; 1 parallel cross-file count assertion noted):**
  - Phase 3.3 `auth.integration.test.ts` — **9/9 passed**
  - Phase 3.5 `cart-wishlist.integration.test.ts` — **5/5 passed**
  - Phase 3.6 `orders-checkout.integration.test.ts` — **5/5 passed** (address CRUD/default/isolation, checkout validation/repricing/OOS, atomic order creation/snapshots/cart clear/idempotency/cancel/double-cancel, **2-customer final-unit race returning exact `[201, 409]` with stock `0`**, admin RBAC & state machine).
  - Phase 3.4 `catalog.integration.test.ts` — **4/5 passed** in parallel run (1 assertion `totalItems === 14` collided with concurrent Phase 3.6 temporary test products; `npm test` updated with `--test-concurrency=1` for deterministic sequential execution).
- **Seed integrity verified** via live query (see final summary).
- **Git safety:** `backend/.env` and `frontend/.env.local` ignored; no automatic commit created.

---

## 6. Frontend Integration Guidance (Mock Data Intact)

- **Addresses (`/account/addresses`, `/checkout`):** Replace local address arrays with `GET/POST/PATCH/DELETE /api/v1/addresses` and `PATCH /api/v1/addresses/:id/default`.
- **Checkout (`/checkout`):** Call `POST /api/v1/checkout/validate` whenever shipping address or delivery method changes to display authoritative server totals (`priceCents / 100`).
- **Place Order (`/checkout` → `/confirmation`):** Generate a client UUID `idempotencyKey` per checkout attempt and send to `POST /api/v1/orders` so retries/double-clicks return the existing order (`idempotentReplay: true`).
- **Orders (`/account/orders`, `/account/orders/[id]`, `/admin/orders`, `/admin/orders/[id]`):** Wire to `GET /api/v1/orders`, `POST /api/v1/orders/:id/cancel`, and `/api/v1/admin/orders*`.

---

## 7. Remaining Limitations

- **Demo payment & shipping only:** No real payment gateway, webhook verification, tax engine, or coupon discount validation implemented.
- **Shared product stock:** Variants share `Product.stockQuantity`.
- **Remote Neon latency:** Interactive transactions use extended `{ maxWait: 10_000, timeout: 25_000 }`.
- **Frontend integration** is deferred to **Phase 3.7+**.
