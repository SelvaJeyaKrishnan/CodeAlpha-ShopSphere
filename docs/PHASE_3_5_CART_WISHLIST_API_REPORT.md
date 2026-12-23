# ShopSphere — Phase 3.5 Cart & Wishlist Backend APIs Report

**Status:** Complete & Verified  
**Database Migrations:** Unchanged (`2 migrations found — Database schema is up to date!`). Zero schema changes required.  
**Scope:** Authenticated, ownership-isolated, variant-aware Cart & Wishlist APIs with server-side integer-cent pricing, PostgreSQL advisory-locked concurrency safety, and integration testing. *(No order/checkout APIs, no frontend edits, Prisma pinned at `6.19.3`.)*

---

## 1. Implemented Endpoints

All endpoints require a valid HTTP-only session cookie via `authenticate`. Every query and mutation scopes strictly to `req.user.id` — `store_admin` and `ops_manager` roles **cannot** read or modify another user's cart or wishlist.

### Cart (`/api/v1/cart`)
| Method | Path | Status Codes | Description |
|---|---|---|---|
| `GET` | `/api/v1/cart` | `200`, `401` | Returns authenticated user's cart, line items, server-calculated prices, stock warnings, and availability flags. |
| `POST` | `/api/v1/cart/items` | `200`, `400`, `401`, `404`, `409` | Adds item or merges matching `(productId, selectedColor, selectedSize)` variant. Validates shared product stock inside a per-user locked transaction. |
| `PATCH` | `/api/v1/cart/items/:id` | `200`, `400`, `401`, `404`, `409` | Updates quantity (`1..99`) of user-owned line item; validates shared product stock across all variants in cart. |
| `DELETE` | `/api/v1/cart/items/:id` | `200`, `401`, `404` | Removes user-owned cart line item (`404` if missing or owned by another user). |
| `DELETE` | `/api/v1/cart` | `200`, `401` | Clears all items in the authenticated user's cart. |

### Wishlist (`/api/v1/wishlist`)
| Method | Path | Status Codes | Description |
|---|---|---|---|
| `GET` | `/api/v1/wishlist` | `200`, `401` | Returns authenticated user's wishlist items with product summaries and live stock/discount metadata. |
| `POST` | `/api/v1/wishlist/items` | `201`, `400`, `401`, `404`, `409` | Saves active product (`409` on duplicate). |
| `DELETE` | `/api/v1/wishlist/items/:productId` | `200`, `401`, `404` | Removes product strictly from the authenticated user's wishlist. |
| `DELETE` | `/api/v1/wishlist` | `200`, `401` | Clears all items in the authenticated user's wishlist. |

---

## 2. Validation, Variant Normalization & Concurrency Rules

- **Zod v4 strict schemas (`backend/src/schemas/cart-wishlist.schemas.ts`):**
  - Unknown fields (`userId`, `unitPriceCents`, `subtotalCents`, `totalCents`) are silently stripped and never trusted.
  - `quantity`: whole integer between `1` and `99`.
  - `selectedColor` / `selectedSize`: trimmed, collapsed whitespace, lowercased, defaulted to `""` (empty string matches the existing PostgreSQL composite unique constraint `(userId, productId, selectedColor, selectedSize)`).
- **Variant behavior:**
  - Same product + same normalized `(color, size)` merges quantities into one row.
  - Same product + different `(color, size)` stays as separate line items.
- **Shared product stock pool:**
  - Because `Product.stockQuantity` tracks one inventory pool per product (no separate per-variant stock table), `addCartItem` and `updateCartItemQuantity` sum quantities across **all variants of that product** in the user's cart before permitting additions/updates.
- **Concurrency safety:**
  - Interactive Prisma `$transaction` acquires a transaction-scoped per-user advisory lock (`SELECT pg_advisory_xact_lock(hashtext(${userId}))`) with `{ maxWait: 10_000, timeout: 20_000 }` to accommodate remote Neon pooled latency.
  - Eliminates `P2034` write-conflict aborts and guarantees exact `200` / `409` enforcement under simultaneous adds.
- **Server-side pricing:**
  - `unitPriceCents = product.priceCents`
  - `lineSubtotalCents = unitPriceCents * quantity`
  - `subtotalCents = sum(lineSubtotalCents)`
  - No coupon/discount logic invented (deferred to a dedicated phase if required).

---

## 3. Request & Response Examples

### `POST /api/v1/cart/items`
```json
{
  "productId": "clx...",
  "quantity": 2,
  "selectedColor": "Titanium",
  "selectedSize": "42mm"
}
```
Response (`200 OK`):
```json
{
  "cart": {
    "itemCount": 2,
    "subtotalCents": 49800,
    "currency": "USD",
    "hasAvailabilityIssues": false,
    "items": [
      {
        "id": "clx_item...",
        "productId": "clx...",
        "quantity": 2,
        "selectedColor": "titanium",
        "selectedSize": "42mm",
        "unitPriceCents": 24900,
        "lineSubtotalCents": 49800,
        "isAvailable": true,
        "stockWarning": "low_stock",
        "maxQuantity": 4,
        "product": {
          "id": "clx...",
          "sku": "SS-ACC-219",
          "name": "Apex Chrono Watch 7",
          "slug": "apex-chrono-watch-7",
          "imageUrl": "/images/prod_watch.png",
          "priceCents": 24900,
          "stockQuantity": 4,
          "isActive": true,
          "category": { "id": "...", "name": "Electronics", "slug": "electronics" }
        }
      }
    ]
  }
}
```

### `POST /api/v1/wishlist/items`
```json
{ "productId": "clx..." }
```
Response (`201 Created`): returns `{ "wishlist": { "itemCount": 1, "items": [ ... ] } }`.

---

## 4. Verification & Test Results

Executed against live Neon PostgreSQL (`neondb`, PostgreSQL `18.7`):

- `prisma:validate` — **Passed** (`exit 0`)
- `prisma:status` — **Passed** (`2 migrations found — Database schema is up to date!`)
- `typecheck:backend` — **Passed** (`exit 0`)
- `lint:backend` — **Passed** (`exit 0`)
- `build:backend` — **Passed** (`exit 0`)
- **Integration suites (19/19 passed):**
  - Phase 3.3 `auth.integration.test.ts` — **9/9 passed** (previous run in this session; auth code unchanged)
  - Phase 3.4 `catalog.integration.test.ts` — **5/5 passed** (previous run in this session; catalog code unchanged)
  - Phase 3.5 `cart-wishlist.integration.test.ts` — **5/5 passed**:
    1. Setup isolated users & inactive temp product
    2. All 9 cart/wishlist routes reject unauthenticated access (`401`)
    3. Empty cart, zero quantity (`400`), unknown product (`404`), inactive product (`400`), out-of-stock basketball (`409`), `userId`/price injection ignored, variant merging (case/whitespace normalized), separate variants, shared stock limit (`409`), valid update, cross-user & admin ownership isolation (`404`), item removal, clear cart
    4. **5-way concurrent add test** against stock `4` → **exact `4 × 200` + `1 × 409`**, **1 merged DB row** with `quantity === 4`
    5. Wishlist unknown (`404`), inactive (`400`), add (`201`), duplicate (`409`), cross-user & admin isolation (`404`), remove (`200`), clear (`200`)
- **Post-test seed integrity check:** `storeSettings: 1`, `categories: 6`, `products: 14`, `users: 0`, `cartItems: 0`, `wishlistItems: 0`, `pro-court-leather-ball` (`SS-SPT-101`): `stockQuantity: 0`, `priceCents: 6800`.
- **Git safety:** `backend/.env` and `frontend/.env.local` confirmed ignored; no automatic commit created.

---

## 5. Frontend Integration Preparation (`StorefrontProvider` Migration Guidance)

No frontend files were modified in Phase 3.5. TypeScript types for the next integration phase:

```ts
export type ApiCartStockWarning = "out_of_stock" | "exceeds_stock" | "low_stock" | null;

export interface ApiCartItem {
  id: string;
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  unitPriceCents: number;
  lineSubtotalCents: number;
  isAvailable: boolean;
  stockWarning: ApiCartStockWarning;
  maxQuantity: number;
  product: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    brand: string | null;
    imageUrl: string | null;
    priceCents: number;
    compareAtPriceCents: number | null;
    stockQuantity: number;
    isActive: boolean;
    category: { id: string; name: string; slug: string };
  };
  createdAt: string;
  updatedAt: string;
}

export interface ApiCartResponse {
  cart: {
    itemCount: number;
    subtotalCents: number;
    currency: "USD";
    hasAvailabilityIssues: boolean;
    items: ApiCartItem[];
  };
}

export interface ApiWishlistResponse {
  wishlist: {
    itemCount: number;
    items: Array<{
      id: string;
      productId: string;
      createdAt: string;
      product: {
        id: string;
        sku: string;
        name: string;
        slug: string;
        brand: string | null;
        imageUrl: string | null;
        priceCents: number;
        compareAtPriceCents: number | null;
        discountPercent: number | null;
        inStock: boolean;
        stockQuantity: number;
        isActive: boolean;
        ratingAverage: number;
        reviewCount: number;
        category: { id: string; name: string; slug: string };
      };
    }>;
  };
}
```

**Replacing `localStorage` in `StorefrontProvider` (future phase):**
- Keep guest carts in `localStorage` while unauthenticated; once signed in via `/api/v1/auth/me`, hydrate cart/wishlist via `apiFetch("/cart")` and `apiFetch("/wishlist")`.
- On sign-in, optionally replay any guest `localStorage` items to `POST /api/v1/cart/items` and `POST /api/v1/wishlist/items` (ignoring `409` duplicates for wishlist), then clear guest storage.
- Replace local mutations with `POST`/`PATCH`/`DELETE` calls returning the authoritative server `cart`/`wishlist` state. Format `unitPriceCents / 100` and `subtotalCents / 100` for UI display.

---

## 6. Remaining Limitations

- **Single stock pool per product:** Variants share `Product.stockQuantity` (no separate per-variant inventory table yet).
- **No coupon/discount engine:** Server computes raw `subtotalCents` only; promo codes deferred to a dedicated phase.
- **Orders, checkout, and frontend wiring** are deferred to **Phase 3.6+**.
- **Test warm-up note:** Neon's pooled cold connect occasionally exceeds Prisma's default 5-second `connect_timeout` on the first query; `cart-wishlist.integration.test.ts` warms up the connection in `before()`.
