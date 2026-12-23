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
const USER_A_EMAIL = `p35-${RUN_ID}-a@example.test`;
const USER_B_EMAIL = `p35-${RUN_ID}-b@example.test`;
const ADMIN_EMAIL = `p35-${RUN_ID}-admin@example.test`;
const PASSWORD = "Strong#Password1!";
const INACTIVE_SLUG = `p35-inactive-${RUN_ID}`;
const INACTIVE_SKU = `P35-INACT-${RUN_ID.toUpperCase()}`;

let server: Server;
let baseUrl = "";
const createdUserIds: string[] = [];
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
  // Warm up Neon connection pool before timed HTTP assertions.
  for (let i = 0; i < 3; i += 1) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      break;
    } catch {
      if (i === 2) throw new Error("Unable to reach Neon test database.");
    }
  }
  const app = createApp();
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  const addr = server.address();
  assert(addr && typeof addr === "object", "Expected TCP server address");
  baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
});

after(async () => {
  resetAllRateLimiters();
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  if (createdProductIds.length > 0) {
    await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
  }
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

describe("Phase 3.5 Cart & Wishlist APIs", () => {
  let tokenA = "";
  let tokenB = "";
  let adminToken = "";
  let userAId = "";
  let watchId = "";
  let watchPriceCents = 0;
  let watchStock = 0;
  let headphonesId = "";
  let basketballId = "";
  let inactiveProductId = "";

  it("sets up isolated users and references seeded products", async () => {
    const regA = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "P35 User A", email: USER_A_EMAIL, password: PASSWORD },
    });
    assert.equal(regA.res.status, 201);
    userAId = String((regA.data.user as Record<string, unknown>).id);
    createdUserIds.push(userAId);
    tokenA = regA.cookies[env.JWT_COOKIE_NAME] ?? "";

    const regB = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "P35 User B", email: USER_B_EMAIL, password: PASSWORD },
    });
    assert.equal(regB.res.status, 201);
    createdUserIds.push(String((regB.data.user as Record<string, unknown>).id));
    tokenB = regB.cookies[env.JWT_COOKIE_NAME] ?? "";

    const regAdmin = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "P35 Admin", email: ADMIN_EMAIL, password: PASSWORD },
    });
    assert.equal(regAdmin.res.status, 201);
    const adminId = String((regAdmin.data.user as Record<string, unknown>).id);
    createdUserIds.push(adminId);
    await prisma.user.update({
      where: { id: adminId },
      data: { role: UserRole.store_admin },
    });
    const adminLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: ADMIN_EMAIL, password: PASSWORD },
    });
    adminToken = adminLogin.cookies[env.JWT_COOKIE_NAME] ?? "";

    const [watch, headphones, basketball, electronics] = await Promise.all([
      prisma.product.findUnique({ where: { slug: "apex-chrono-watch-7" } }),
      prisma.product.findUnique({ where: { slug: "acoustic-studio-xm5" } }),
      prisma.product.findUnique({ where: { slug: "pro-court-leather-ball" } }),
      prisma.category.findUnique({ where: { slug: "electronics" } }),
    ]);
    assert(watch && headphones && basketball && electronics, "Seeded products required");
    watchId = watch.id;
    watchPriceCents = watch.priceCents;
    watchStock = watch.stockQuantity; // 4 in seeded data
    headphonesId = headphones.id;
    basketballId = basketball.id;

    const inactive = await prisma.product.create({
      data: {
        sku: INACTIVE_SKU,
        slug: INACTIVE_SLUG,
        name: "P35 Inactive Product",
        description: "Temporary inactive product for cart/wishlist tests.",
        priceCents: 5000,
        stockQuantity: 10,
        isActive: false,
        imageUrls: ["/images/prod_headphones.png"],
        categoryId: electronics.id,
      },
    });
    inactiveProductId = inactive.id;
    createdProductIds.push(inactiveProductId);
  });

  it("requires authentication for all cart and wishlist routes", async () => {
    const endpoints: Array<[string, string]> = [
      ["GET", "/cart"],
      ["POST", "/cart/items"],
      ["PATCH", "/cart/items/some-id"],
      ["DELETE", "/cart/items/some-id"],
      ["DELETE", "/cart"],
      ["GET", "/wishlist"],
      ["POST", "/wishlist/items"],
      ["DELETE", "/wishlist/items/some-id"],
      ["DELETE", "/wishlist"],
    ];

    for (const [method, path] of endpoints) {
      const res = await apiJson(path, { method });
      assert.equal(res.res.status, 401, `${method} ${path} must return 401`);
    }
  });

  it("handles empty cart, variant merging, separate variants, server-side pricing, and stock limits", async () => {
    const empty = await apiJson("/cart", {
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(empty.res.status, 200);
    assert.equal((empty.data.cart as Record<string, unknown>).itemCount, 0);
    assert.equal((empty.data.cart as Record<string, unknown>).subtotalCents, 0);

    // Invalid quantity (0 / negative) rejected.
    const zeroQty = await apiJson("/cart/items", {
      method: "POST",
      body: { productId: watchId, quantity: 0 },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(zeroQty.res.status, 400);

    // Unknown product rejected (404).
    const unknown = await apiJson("/cart/items", {
      method: "POST",
      body: { productId: "nonexistent-prod-id", quantity: 1 },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(unknown.res.status, 404);

    // Inactive product rejected (400).
    const inactive = await apiJson("/cart/items", {
      method: "POST",
      body: { productId: inactiveProductId, quantity: 1 },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(inactive.res.status, 400);

    // Out-of-stock basketball rejected (409).
    const oos = await apiJson("/cart/items", {
      method: "POST",
      body: { productId: basketballId, quantity: 1 },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(oos.res.status, 409);

    // Add variant 1 with injected price/userId — server must ignore injected fields.
    const add1 = await apiJson("/cart/items", {
      method: "POST",
      body: {
        productId: watchId,
        quantity: 1,
        selectedColor: "  Titanium  ",
        selectedSize: "42mm",
        userId: "someone-else",
        unitPriceCents: 1,
        subtotalCents: 1,
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(add1.res.status, 200);
    const cart1 = add1.data.cart as {
      itemCount: number;
      subtotalCents: number;
      items: Array<{ id: string; selectedColor: string; selectedSize: string; quantity: number; unitPriceCents: number }>;
    };
    assert.equal(cart1.itemCount, 1);
    assert.equal(cart1.subtotalCents, watchPriceCents);
    assert.equal(cart1.items[0]?.selectedColor, "titanium");
    assert.equal(cart1.items[0]?.unitPriceCents, watchPriceCents);

    // Add SAME variant again (different casing/whitespace) -> merges into 1 line item with qty 2.
    const merge = await apiJson("/cart/items", {
      method: "POST",
      body: {
        productId: watchId,
        quantity: 1,
        selectedColor: "titanium",
        selectedSize: " 42MM ",
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(merge.res.status, 200);
    const cartMerged = merge.data.cart as typeof cart1;
    assert.equal(cartMerged.items.length, 1);
    assert.equal(cartMerged.itemCount, 2);
    assert.equal(cartMerged.subtotalCents, watchPriceCents * 2);

    // Add DIFFERENT variant -> stays separate line item (total qty 3 of 4 in stock).
    const diffVariant = await apiJson("/cart/items", {
      method: "POST",
      body: {
        productId: watchId,
        quantity: 1,
        selectedColor: "obsidian",
        selectedSize: "45mm",
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(diffVariant.res.status, 200);
    const cartDiff = diffVariant.data.cart as typeof cart1;
    assert.equal(cartDiff.items.length, 2);
    assert.equal(cartDiff.itemCount, 3);
    assert.equal(cartDiff.subtotalCents, watchPriceCents * 3);

    // Adding 2 more exceeds shared product stock (watchStock = 4) -> 409!
    const exceed = await apiJson("/cart/items", {
      method: "POST",
      body: {
        productId: watchId,
        quantity: 2,
        selectedColor: "obsidian",
        selectedSize: "45mm",
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(exceed.res.status, 409);

    const line1Id = cartDiff.items[0]!.id;

    // Update quantity strictly within stock (3 -> 4 total).
    const updated = await apiJson(`/cart/items/${line1Id}`, {
      method: "PATCH",
      body: { quantity: 3 },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(updated.res.status, 200);
    assert.equal((updated.data.cart as typeof cart1).itemCount, watchStock);

    // User B and Admin CANNOT update or delete User A's cart item (returns 404).
    const userBPatch = await apiJson(`/cart/items/${line1Id}`, {
      method: "PATCH",
      body: { quantity: 1 },
      cookies: { [env.JWT_COOKIE_NAME]: tokenB },
    });
    assert.equal(userBPatch.res.status, 404);

    const adminDelete = await apiJson(`/cart/items/${line1Id}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: adminToken },
    });
    assert.equal(adminDelete.res.status, 404);

    // User A removes one line item, then clears cart.
    const removed = await apiJson(`/cart/items/${line1Id}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(removed.res.status, 200);
    assert.equal((removed.data.cart as typeof cart1).items.length, 1);

    const cleared = await apiJson("/cart", {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(cleared.res.status, 200);
    assert.equal((cleared.data.cart as typeof cart1).itemCount, 0);
  });

  it("handles concurrent adds safely without duplicate rows or exceeding stock", async () => {
    // Watch has stock = 4. Send 5 simultaneous adds of 1 unit of the SAME variant.
    const results = await Promise.all(
      Array.from({ length: 5 }).map(() =>
        apiJson("/cart/items", {
          method: "POST",
          body: { productId: watchId, quantity: 1, selectedColor: "", selectedSize: "" },
          cookies: { [env.JWT_COOKIE_NAME]: tokenB },
        }),
      ),
    );

    const okCount = results.filter((r) => r.res.status === 200).length;
    const conflictCount = results.filter((r) => r.res.status === 409).length;
    assert.equal(okCount, watchStock, `Expected exactly ${watchStock} adds to succeed`);
    assert.equal(conflictCount, 1, "Expected 1 add to be rejected with 409");

    const cartRows = await prisma.cartItem.findMany({
      where: { user: { email: USER_B_EMAIL }, productId: watchId },
    });
    assert.equal(cartRows.length, 1, "Composite unique constraint must merge into 1 row");
    assert.equal(cartRows[0]?.quantity, watchStock);

    await apiJson("/cart", {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: tokenB },
    });
  });

  it("handles wishlist add, duplicate conflict, ownership isolation, remove, and clear", async () => {
    // Unknown & inactive product checks.
    const unknown = await apiJson("/wishlist/items", {
      method: "POST",
      body: { productId: "unknown-id" },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(unknown.res.status, 404);

    const inactive = await apiJson("/wishlist/items", {
      method: "POST",
      body: { productId: inactiveProductId },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(inactive.res.status, 400);

    // Add valid product.
    const added = await apiJson("/wishlist/items", {
      method: "POST",
      body: { productId: headphonesId },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(added.res.status, 201);
    assert.equal((added.data.wishlist as Record<string, unknown>).itemCount, 1);

    // Duplicate add returns 409.
    const dup = await apiJson("/wishlist/items", {
      method: "POST",
      body: { productId: headphonesId },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(dup.res.status, 409);

    // User B and Admin cannot delete User A's wishlist item.
    const userBDel = await apiJson(`/wishlist/items/${headphonesId}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: tokenB },
    });
    assert.equal(userBDel.res.status, 404);

    const adminDel = await apiJson(`/wishlist/items/${headphonesId}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: adminToken },
    });
    assert.equal(adminDel.res.status, 404);

    // Verify User A still has item, remove it, add again, then clear.
    const getA = await apiJson("/wishlist", {
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal((getA.data.wishlist as Record<string, unknown>).itemCount, 1);

    const removed = await apiJson(`/wishlist/items/${headphonesId}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(removed.res.status, 200);
    assert.equal((removed.data.wishlist as Record<string, unknown>).itemCount, 0);

    await apiJson("/wishlist/items", {
      method: "POST",
      body: { productId: headphonesId },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    const cleared = await apiJson("/wishlist", {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(cleared.res.status, 200);
    assert.equal((cleared.data.wishlist as Record<string, unknown>).itemCount, 0);
  });
});
