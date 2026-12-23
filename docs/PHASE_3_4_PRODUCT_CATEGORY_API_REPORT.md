# ShopSphere — Phase 3.4 Product & Category Management APIs Report

**Status:** Complete & Verified  
**Database Migrations:** Unchanged (`2 migrations found — Database schema is up to date!`). Zero schema changes required.  
**Scope:** Public and Admin Category & Product APIs, Zod validation, DB-level pagination/filtering/sorting, safe delete protections, RBAC enforcement, integration tests, and frontend integration preparation. *(No cart/wishlist/order APIs, no frontend edits, Prisma pinned at `6.19.3`.)*

---

## 1. Endpoints Implemented

### Public Categories (`/api/v1/categories`)
| Method | Path | Auth | Status Codes | Description |
|---|---|---|---|---|
| `GET` | `/api/v1/categories` | Public | `200` | Lists active categories sorted deterministically (`sortOrder ASC, name ASC`) with active `productCount`. |
| `GET` | `/api/v1/categories/:slug` | Public | `200`, `400`, `404` | Returns active category by slug (`404` if missing or inactive). |

### Public Products (`/api/v1/products`)
| Method | Path | Auth | Status Codes | Description |
|---|---|---|---|---|
| `GET` | `/api/v1/products` | Public | `200`, `400` | Paginated DB-level filtered/sorted catalog listing (active products & categories only). |
| `GET` | `/api/v1/products/featured` | Public | `200`, `400` | Returns featured/bestseller/trending active products (`?limit=`, default `8`, max `24`). |
| `GET` | `/api/v1/products/related/:slug` | Public | `200`, `400`, `404` | Returns related active products from the same category (top-up from bestsellers if fewer than `limit`), excluding target. |
| `GET` | `/api/v1/products/:slug` | Public | `200`, `400`, `404` | Full product detail with discount calculation, stock status, specs, category, and flags. |

*(Route order note: `/featured` and `/related/:slug` are mounted before `/:slug` in `products.ts`.)*

### Admin Categories (`/api/v1/admin/categories`) — Requires `store_admin` or `ops_manager`
| Method | Path | Auth | Status Codes | Description |
|---|---|---|---|---|
| `POST` | `/api/v1/admin/categories` | `authenticate` + `requireAdmin` | `201`, `400`, `401`, `403`, `409` | Create category with unique `name` and `slug`. |
| `PATCH` | `/api/v1/admin/categories/:id` | `authenticate` + `requireAdmin` | `200`, `400`, `401`, `403`, `404`, `409` | Update category fields (at least one field required). |
| `DELETE` | `/api/v1/admin/categories/:id` | `authenticate` + `requireAdmin` | `200`, `400`, `401`, `403`, `404`, `409` | Deletes category only when **0 products** reference it; otherwise returns `409` (no cascading delete). |

### Admin Products (`/api/v1/admin/products`) — Requires `store_admin` or `ops_manager`
| Method | Path | Auth | Status Codes | Description |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/products` | `authenticate` + `requireAdmin` | `200`, `400`, `401`, `403` | Paginated admin product list (includes inactive/draft items, `stockStatus`, `reorderThreshold`). |
| `GET` | `/api/v1/admin/products/:id` | `authenticate` + `requireAdmin` | `200`, `400`, `401`, `403`, `404` | Single admin product detail by ID. |
| `POST` | `/api/v1/admin/products` | `authenticate` + `requireAdmin` | `201`, `400`, `401`, `403`, `409` | Create product (validates category exists, unique SKU/slug, integer-cent prices, non-negative stock). |
| `PATCH` | `/api/v1/admin/products/:id` | `authenticate` + `requireAdmin` | `200`, `400`, `401`, `403`, `404`, `409` | Partial update including stock quantity, price, specs, flags, and `isActive` toggle. |
| `DELETE` | `/api/v1/admin/products/:id` | `authenticate` + `requireAdmin` | `200`, `400`, `401`, `403`, `404`, `409` | Deletes product only if **0 `OrderItem` rows** reference it; otherwise returns `409` advising deactivation to preserve order history. |

---

## 2. Query Parameters

### `GET /api/v1/products`
| Param | Type / Constraints | Default | Description |
|---|---|---|---|
| `page` | int `1..1000` | `1` | 1-based page number |
| `pageSize` | int `1..50` | `12` | Controlled page size limit |
| `search` | string `<= 120` | — | Case-insensitive match across `name`, `description`, `brand`, `sku` |
| `category` | string `<= 120` | — | Matches active category `slug` or `name` (case-insensitive) |
| `minPriceCents` | int `>= 0` | — | Lower bound (inclusive) in integer cents |
| `maxPriceCents` | int `>= 0` | — | Upper bound (inclusive, must be `>= minPriceCents`) |
| `minRating` | number `0..5` | — | Minimum `ratingAverage` |
| `inStock` | `"true" \| "false"` | — | `true` filters `stockQuantity > 0`, `false` filters `<= 0` |
| `discounted` | `"true" \| "false"` | — | `true` filters products with `compareAtPriceCents IS NOT NULL` |
| `trending` / `bestseller` / `isNew` / `featured` | `"true" \| "false"` | — | Collection flag filters |
| `sort` | `"featured" \| "newest" \| "price_asc" \| "price_desc" \| "rating"` | `"featured"` | Strictly allowlisted Prisma `orderBy` |

### `GET /api/v1/admin/products`
Supports `page`, `pageSize` (`<= 50`), `search` (`name`/`sku`/`brand`), `categoryId`, `isActive` (`"true"|"false"`), `stockStatus` (`"all"|"in_stock"|"low_stock"|"out_of_stock"`), and `sort` (`"newest"|"name"|"price_asc"|"price_desc"|"stock"`).

---

## 3. Validation & Security Rules

- **Zod v4 strict schemas (`backend/src/schemas/catalog.schemas.ts`):**
  - Slug: lowercase alphanumeric + single hyphens (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
  - SKU: uppercase alphanumeric + hyphens (`^[A-Z0-9]+(?:-[A-Z0-9]+)*$`).
  - Image URLs: must start with `/images/`, `https://`, or `http://`.
  - Prices: non-negative integers in cents; `compareAtPriceCents >= priceCents` checked on both create and partial update (comparing merged values).
  - Stock quantities & `reorderThreshold`: non-negative integers (`0..1_000_000`).
- **RBAC:** Every `/api/v1/admin/*` route executes `router.use(authenticate, requireAdmin)` — unauthenticated requests receive `401`, `customer` receives `403`, only DB-verified active `store_admin` / `ops_manager` accounts pass.
- **No unrestricted stock mutation endpoint:** Stock updates go exclusively through authenticated `PATCH /api/v1/admin/products/:id` with non-negative integer validation.
- **Historical & taxonomy integrity:** Category delete blocked (`409`) when products exist; product delete blocked (`409`) when referenced by historical `order_items`.
- **Clean errors:** Prisma `P2002`/`P2003`/`P2025` translated to `409`/`400`/`404` without exposing internal stack traces or SQL messages.

---

## 4. Verification & Integration Tests

Executed against live Neon PostgreSQL (`neondb`, PostgreSQL `18.7`):

- `prisma:validate` — **Passed** (`exit 0`)
- `prisma:status` — **Passed** (`2 migrations found — Database schema is up to date!`)
- `typecheck:backend` — **Passed** (`exit 0`)
- `lint:backend` — **Passed** (`exit 0`)
- `build:backend` — **Passed** (`exit 0`)
- `npm --prefix backend test` — **Passed (`14/14`, `fail 0`, `exit 0`)**:
  - **Phase 3.3 auth suite (`9/9`):** all passed unchanged.
  - **Phase 3.4 catalog suite (`5/5`):**
    1. Isolated `customer` & `store_admin` session setup
    2. Public category list (6 seeded + counts), slug lookup, `404` unknown slug
    3. Public product pagination (`14` total, `pageSize=5`, `3` pages), invalid `pageSize`/`sort` (`400`), search, category filter, price range filter, `inStock=true` (`13`), `price_asc`/`price_desc` sorting, `/featured`, detail + `discountPercent`, invalid slug (`404`), `/related/:slug` excluding target
    4. Admin category RBAC (`401`/`403`), create (`201`), duplicate slug (`409`), update (`200`), delete conflict on seeded `electronics` (`409`)
    5. Admin product RBAC (`403`), invalid category (`400`), negative stock (`400`), create (`201`, `low_stock`, `25%`), duplicate SKU (`409`), duplicate slug (`409`), list & get by ID, update price/stock/deactivate (`404` publicly), category delete blocked (`409`), safe cleanup delete of temp product then temp category (`200`)
- **Post-test seed integrity check:** `storeSettings: 1`, `categories: 6`, `products: 14`, `users: 0`, `pro-court-leather-ball` (`SS-SPT-101`): `stockQuantity: 0`, `priceCents: 6800`.
- **Git safety:** `backend/.env` and `frontend/.env.local` confirmed ignored; no automatic commit created.

---

## 5. Frontend Integration Preparation (Guidance Only — Mock Data Intact)

### Shared TypeScript API Types (for future Phase 3.5+ wiring)
```ts
export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  productCount: number;
}

export interface ApiProductSpec {
  label: string;
  value: string;
}

export interface ApiProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  discountPercent: number | null;
  inStock: boolean;
  stockQuantity: number;
  imageUrls: string[];
  specs: ApiProductSpec[] | null;
  ratingAverage: number;
  reviewCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  category: { id: string; name: string; slug: string };
  createdAt: string;
}

export interface ApiPagination {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}
```

### Example Request & Response
`GET /api/v1/products?category=electronics&sort=price_asc&page=1&pageSize=2`
```json
{
  "items": [
    {
      "id": "...",
      "sku": "SS-AUD-088",
      "name": "Studio AirBuds Pro 2",
      "slug": "studio-airbuds-pro-2",
      "priceCents": 19900,
      "compareAtPriceCents": 27900,
      "discountPercent": 28,
      "inStock": true,
      "stockQuantity": 18,
      "imageUrls": ["/images/prod_earbuds.png"],
      "category": { "id": "...", "name": "Electronics", "slug": "electronics" }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "pageSize": 2,
    "totalItems": 7,
    "totalPages": 4
  }
}
```

### Mapping Guidance
- **`/shop` (`catalogue.ts`):** Convert dollar filter inputs (`minPrice`, `maxPrice`) to integer cents (`Math.round(dollars * 100)`); map UI sort `"recommended"` → `"featured"`, `"price-asc"` → `"price_asc"`, `"price-desc"` → `"price_desc"`, `"rating"` → `"rating"`. Display `priceCents / 100` using existing `formatCurrency()`.
- **`/product/[slug]` (`product-details.ts`):** Fetch `GET /api/v1/products/${slug}` and `GET /api/v1/products/related/${slug}?limit=4`. Map `imageUrls[0]` as primary image, `specs` directly to specification table, `inStock` / `stockQuantity` to buy-box availability and max quantity stepper.

---

## 6. Remaining Limitations

- **Product variants:** Color/size variant swatches are still represented as frontend mock metadata; the current `Product` table stores a single SKU/stock per product (can be expanded with a `ProductVariant` table later if per-variant inventory is needed).
- **Sorting by `"discount"`:** Not a Prisma scalar column orderBy (would require a computed/stored `discountPercent` column or SQL expression); currently supported via `discounted=true` filter + price/rating sorts.
- **Admin `low_stock` filter:** Uses a fixed threshold `< 10` in the SQL `WHERE` clause (Prisma cannot compare two columns `stockQuantity < reorderThreshold` directly without raw SQL; `stockStatus` in the response uses the exact per-product `reorderThreshold`).
- **Cart, wishlist, orders, and frontend wiring** are intentionally deferred to Phase 3.5+.
