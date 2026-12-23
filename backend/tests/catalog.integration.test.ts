import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { UserRole } from "@prisma/client";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/lib/prisma.js";
import { resetAllRateLimiters } from "../src/middleware/rate-limit.js";

const RUN_ID = randomUUID().slice(0, 8);
const ADMIN_EMAIL = `p34-${RUN_ID}-admin@example.test`;
const CUSTOMER_EMAIL = `p34-${RUN_ID}-customer@example.test`;
const PASSWORD = "Strong#Password1!";
const TEST_CAT_SLUG = `p34-cat-${RUN_ID}`;
const TEST_PROD_SLUG = `p34-prod-${RUN_ID}`;
const TEST_PROD_SKU = `P34-${RUN_ID.toUpperCase()}-1`;

let server: Server;
let baseUrl = "";
const createdUserIds: string[] = [];
const createdCategoryIds: string[] = [];
const createdProductIds: string[] = [];

function parseSetCookies(res: Response): Record<string, string> {
  const raw = res.headers.getSetCookie?.() ?? [];
  const map: Record<string, string> = {};
  for (const header of raw) {
    const first = header.split(";")[0];
    if (!first) continue;
    const eq = first.indexOf("=");
    if (eq === -1) continue;
    map[first.slice(0, eq).trim()] = first.slice(eq + 1).trim();
  }
  return map;
}

async function apiJson(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    cookies?: Record<string, string | undefined>;
  } = {},
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.cookies) {
    const hdr = Object.entries(options.cookies)
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
    if (hdr) headers.Cookie = hdr;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json()) as Record<string, unknown>;
  return { res, data, cookies: parseSetCookies(res) };
}

before(async () => {
  resetAllRateLimiters();
  const app = createApp();
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  const addr = server.address();
  assert(addr && typeof addr === "object", "Expected TCP server address");
  baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
});

after(async () => {
  resetAllRateLimiters();
  if (createdProductIds.length > 0) {
    await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
  }
  if (createdCategoryIds.length > 0) {
    await prisma.category.deleteMany({ where: { id: { in: createdCategoryIds } } });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

describe("Phase 3.4 Category & Product APIs", () => {
  let customerAccess = "";
  let adminAccess = "";
  let seededElectronicsId = "";
  let createdCategoryId = "";
  let createdProductId = "";

  it("sets up isolated customer and store_admin test sessions", async () => {
    const cReg = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "P34 Customer", email: CUSTOMER_EMAIL, password: PASSWORD },
    });
    assert.equal(cReg.res.status, 201);
    createdUserIds.push(String((cReg.data.user as Record<string, unknown>).id));
    customerAccess = cReg.cookies[env.JWT_COOKIE_NAME] ?? "";

    const aReg = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "P34 Admin", email: ADMIN_EMAIL, password: PASSWORD },
    });
    assert.equal(aReg.res.status, 201);
    const adminId = String((aReg.data.user as Record<string, unknown>).id);
    createdUserIds.push(adminId);

    await prisma.user.update({
      where: { id: adminId },
      data: { role: UserRole.store_admin },
    });

    const aLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: ADMIN_EMAIL, password: PASSWORD },
    });
    assert.equal(aLogin.res.status, 200);
    adminAccess = aLogin.cookies[env.JWT_COOKIE_NAME] ?? "";
    assert.ok(customerAccess && adminAccess);
  });

  it("lists seeded active categories with product counts, fetches by slug, and 404s unknown slugs", async () => {
    const list = await apiJson("/categories");
    assert.equal(list.res.status, 200);
    const items = list.data.items as Array<Record<string, unknown>>;
    assert.equal(items.length, 6);

    const elec = items.find((c) => c.slug === "electronics");
    assert.ok(elec);
    assert.ok(Number(elec.productCount) > 0);
    seededElectronicsId = String(elec.id);

    const bySlug = await apiJson("/categories/electronics");
    assert.equal(bySlug.res.status, 200);
    assert.equal((bySlug.data.category as Record<string, unknown>).slug, "electronics");

    const missing = await apiJson("/categories/does-not-exist-cat");
    assert.equal(missing.res.status, 404);
  });

  it("supports public product pagination, search, filters, sorting, featured, related, and details", async () => {
    const page1 = await apiJson("/products?page=1&pageSize=5");
    assert.equal(page1.res.status, 200);
    const pagination = page1.data.pagination as Record<string, number>;
    assert.equal(pagination.currentPage, 1);
    assert.equal(pagination.pageSize, 5);
    assert.equal(pagination.totalItems, 14);
    assert.equal(pagination.totalPages, 3);
    assert.equal((page1.data.items as unknown[]).length, 5);

    // Uncontrolled page size rejected with 400.
    const badSize = await apiJson("/products?pageSize=999");
    assert.equal(badSize.res.status, 400);

    // Invalid sort rejected with 400.
    const badSort = await apiJson("/products?sort=sql_injection");
    assert.equal(badSort.res.status, 400);

    // Search.
    const search = await apiJson("/products?search=XM5");
    assert.equal(search.res.status, 200);
    assert.equal((search.data.items as Array<Record<string, unknown>>)[0]?.slug, "acoustic-studio-xm5");

    // Category filter.
    const byCat = await apiJson("/products?category=sports");
    assert.equal(byCat.res.status, 200);
    assert.equal((byCat.data.items as Array<Record<string, unknown>>).length, 1);
    assert.equal((byCat.data.items as Array<Record<string, unknown>>)[0]?.inStock, false);

    // Price range filter ($100–$300 = 10000–30000 cents).
    const price = await apiJson("/products?minPriceCents=10000&maxPriceCents=30000");
    assert.equal(price.res.status, 200);
    for (const item of price.data.items as Array<{ priceCents: number }>) {
      assert.ok(item.priceCents >= 10000 && item.priceCents <= 30000);
    }

    // In-stock filter excludes out-of-stock basketball.
    const inStock = await apiJson("/products?inStock=true&pageSize=50");
    assert.equal(inStock.res.status, 200);
    assert.equal((inStock.data.pagination as Record<string, number>).totalItems, 13);

    // Price sorting ascending & descending.
    const asc = await apiJson("/products?sort=price_asc&pageSize=50");
    const ascPrices = (asc.data.items as Array<{ priceCents: number }>).map((p) => p.priceCents);
    assert.ok(ascPrices[0]! <= ascPrices[ascPrices.length - 1]!);

    const desc = await apiJson("/products?sort=price_desc&pageSize=50");
    const descPrices = (desc.data.items as Array<{ priceCents: number }>).map((p) => p.priceCents);
    assert.ok(descPrices[0]! >= descPrices[descPrices.length - 1]!);

    // Featured products.
    const featured = await apiJson("/products/featured?limit=4");
    assert.equal(featured.res.status, 200);
    assert.equal((featured.data.items as unknown[]).length, 4);

    // Product detail & discount calculation.
    const detail = await apiJson("/products/acoustic-studio-xm5");
    assert.equal(detail.res.status, 200);
    const prod = detail.data.product as Record<string, unknown>;
    assert.equal(prod.sku, "SS-AUD-104");
    assert.equal(prod.priceCents, 27900);
    assert.equal(prod.discountPercent, 30);

    // Invalid slug returns 404.
    const missing = await apiJson("/products/nonexistent-slug-999");
    assert.equal(missing.res.status, 404);

    // Related products excludes target product.
    const related = await apiJson("/products/related/acoustic-studio-xm5?limit=4");
    assert.equal(related.res.status, 200);
    const relItems = related.data.items as Array<{ slug: string }>;
    assert.equal(relItems.length, 4);
    assert.ok(relItems.every((p) => p.slug !== "acoustic-studio-xm5"));
  });

  it("enforces admin RBAC and safe category CRUD + deletion conflict", async () => {
    const unauth = await apiJson("/admin/categories", {
      method: "POST",
      body: { name: "Unauth Cat", slug: `unauth-${RUN_ID}` },
    });
    assert.equal(unauth.res.status, 401);

    const custDenied = await apiJson("/admin/categories", {
      method: "POST",
      body: { name: "Cust Cat", slug: `cust-${RUN_ID}` },
      cookies: { [env.JWT_COOKIE_NAME]: customerAccess },
    });
    assert.equal(custDenied.res.status, 403);

    // Create category as admin.
    const created = await apiJson("/admin/categories", {
      method: "POST",
      body: {
        name: `P34 Category ${RUN_ID}`,
        slug: TEST_CAT_SLUG,
        description: "Temporary integration test category",
      },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(created.res.status, 201);
    createdCategoryId = String((created.data.category as Record<string, unknown>).id);
    createdCategoryIds.push(createdCategoryId);

    // Duplicate slug returns 409.
    const dup = await apiJson("/admin/categories", {
      method: "POST",
      body: { name: `P34 Dup ${RUN_ID}`, slug: TEST_CAT_SLUG },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(dup.res.status, 409);

    // Update category.
    const updated = await apiJson(`/admin/categories/${createdCategoryId}`, {
      method: "PATCH",
      body: { description: "Updated temp description" },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(updated.res.status, 200);
    assert.equal(
      (updated.data.category as Record<string, unknown>).description,
      "Updated temp description",
    );

    // Refuses deleting seeded category that still has products (409).
    const conflictDelete = await apiJson(`/admin/categories/${seededElectronicsId}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(conflictDelete.res.status, 409);
  });

  it("enforces admin product CRUD, SKU/slug uniqueness, stock validation, and safe delete", async () => {
    // Customer denied admin products endpoint.
    const custDenied = await apiJson("/admin/products", {
      cookies: { [env.JWT_COOKIE_NAME]: customerAccess },
    });
    assert.equal(custDenied.res.status, 403);

    // Invalid categoryId rejected (400).
    const badCat = await apiJson("/admin/products", {
      method: "POST",
      body: {
        sku: TEST_PROD_SKU,
        name: "Bad Cat Product",
        slug: TEST_PROD_SLUG,
        description: "Product referencing nonexistent category.",
        priceCents: 10000,
        stockQuantity: 5,
        imageUrls: ["/images/prod_headphones.png"],
        categoryId: "nonexistent-category-id",
      },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(badCat.res.status, 400);

    // Negative stock rejected (400).
    const negStock = await apiJson("/admin/products", {
      method: "POST",
      body: {
        sku: TEST_PROD_SKU,
        name: "Neg Stock Product",
        slug: TEST_PROD_SLUG,
        description: "Product with invalid negative stock quantity.",
        priceCents: 10000,
        stockQuantity: -2,
        imageUrls: ["/images/prod_headphones.png"],
        categoryId: createdCategoryId,
      },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(negStock.res.status, 400);

    // Valid create.
    const created = await apiJson("/admin/products", {
      method: "POST",
      body: {
        sku: TEST_PROD_SKU,
        name: `P34 Product ${RUN_ID}`,
        slug: TEST_PROD_SLUG,
        brand: "ShopSphere QA",
        description: "Temporary integration test product for Phase 3.4.",
        priceCents: 15000,
        compareAtPriceCents: 20000,
        stockQuantity: 8,
        reorderThreshold: 10,
        specs: [{ label: "Weight", value: "250 g" }],
        imageUrls: ["/images/prod_headphones.png"],
        categoryId: createdCategoryId,
      },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(created.res.status, 201);
    const createdProd = created.data.product as Record<string, unknown>;
    createdProductId = String(createdProd.id);
    createdProductIds.push(createdProductId);
    assert.equal(createdProd.stockStatus, "low_stock");
    assert.equal(createdProd.discountPercent, 25);

    // Duplicate SKU (409).
    const dupSku = await apiJson("/admin/products", {
      method: "POST",
      body: {
        sku: TEST_PROD_SKU,
        name: "Dup SKU",
        slug: `${TEST_PROD_SLUG}-other`,
        description: "Duplicate SKU test product description.",
        priceCents: 10000,
        stockQuantity: 5,
        imageUrls: ["/images/prod_headphones.png"],
        categoryId: createdCategoryId,
      },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(dupSku.res.status, 409);

    // Duplicate slug (409).
    const dupSlug = await apiJson("/admin/products", {
      method: "POST",
      body: {
        sku: `P34-${RUN_ID.toUpperCase()}-2`,
        name: "Dup Slug",
        slug: TEST_PROD_SLUG,
        description: "Duplicate slug test product description.",
        priceCents: 10000,
        stockQuantity: 5,
        imageUrls: ["/images/prod_headphones.png"],
        categoryId: createdCategoryId,
      },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(dupSlug.res.status, 409);

    // Admin list & get by ID.
    const adminList = await apiJson(`/admin/products?search=${encodeURIComponent(TEST_PROD_SKU)}`, {
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(adminList.res.status, 200);
    assert.equal((adminList.data.items as unknown[]).length, 1);

    const adminGet = await apiJson(`/admin/products/${createdProductId}`, {
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(adminGet.res.status, 200);

    // Update product price, stock, and deactivate.
    const updated = await apiJson(`/admin/products/${createdProductId}`, {
      method: "PATCH",
      body: { priceCents: 14000, stockQuantity: 25, isActive: false },
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(updated.res.status, 200);
    const updatedProd = updated.data.product as Record<string, unknown>;
    assert.equal(updatedProd.priceCents, 14000);
    assert.equal(updatedProd.stockStatus, "in_stock");
    assert.equal(updatedProd.isActive, false);

    // Deactivated product hidden from public slug lookup.
    const publicHidden = await apiJson(`/products/${TEST_PROD_SLUG}`);
    assert.equal(publicHidden.res.status, 404);

    // Delete category while temp product still assigned must return 409.
    const catBlocked = await apiJson(`/admin/categories/${createdCategoryId}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(catBlocked.res.status, 409);

    // Delete unreferenced temp product succeeds, then temp category deletes cleanly.
    const prodDeleted = await apiJson(`/admin/products/${createdProductId}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(prodDeleted.res.status, 200);
    createdProductIds.length = 0;

    const catDeleted = await apiJson(`/admin/categories/${createdCategoryId}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(catDeleted.res.status, 200);
    createdCategoryIds.length = 0;
  });
});
