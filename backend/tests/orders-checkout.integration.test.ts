import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { OrderStatus, PaymentStatus, UserRole } from "@prisma/client";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/lib/prisma.js";
import { resetAllRateLimiters } from "../src/middleware/rate-limit.js";

const RUN_ID = randomUUID().slice(0, 8);
const USER_A_EMAIL = `p36-${RUN_ID}-a@example.test`;
const USER_B_EMAIL = `p36-${RUN_ID}-b@example.test`;
const ADMIN_EMAIL = `p36-${RUN_ID}-admin@example.test`;
const PASSWORD = "Strong#Password1!";
const RACE_SKU = `P36-RACE-${RUN_ID.toUpperCase()}`;
const RACE_SLUG = `p36-race-${RUN_ID}`;
const ITEM_SKU = `P36-ITEM-${RUN_ID.toUpperCase()}`;
const ITEM_SLUG = `p36-item-${RUN_ID}`;

let server: Server;
let baseUrl = "";
const createdUserIds: string[] = [];
const createdOrderIds: string[] = [];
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
    headers?: Record<string, string>;
    cookies?: Record<string, string | undefined>;
  } = {},
) {
  const headers: Record<string, string> = { ...options.headers };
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
  // Clean up strictly synthetic test records in FK-safe order (never touching seeded data).
  if (createdOrderIds.length > 0) {
    await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
  }
  if (createdUserIds.length > 0) {
    await prisma.order.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  if (createdProductIds.length > 0) {
    await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
  }
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

describe("Phase 3.6 Addresses, Checkout & Orders APIs", () => {
  let tokenA = "";
  let tokenB = "";
  let adminToken = "";
  let addrA1 = "";
  let addrA2 = "";
  let addrB1 = "";
  let tempProdId = "";
  let raceProdId = "";
  let basketballId = "";
  let orderAId = "";

  it("sets up isolated users and temporary test products (never modifying seeded stock)", async () => {
    const regA = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "P36 User A", email: USER_A_EMAIL, password: PASSWORD },
    });
    assert.equal(regA.res.status, 201);
    createdUserIds.push(String((regA.data.user as Record<string, unknown>).id));
    tokenA = regA.cookies[env.JWT_COOKIE_NAME] ?? "";

    const regB = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "P36 User B", email: USER_B_EMAIL, password: PASSWORD },
    });
    assert.equal(regB.res.status, 201);
    createdUserIds.push(String((regB.data.user as Record<string, unknown>).id));
    tokenB = regB.cookies[env.JWT_COOKIE_NAME] ?? "";

    const regAdmin = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "P36 Admin", email: ADMIN_EMAIL, password: PASSWORD },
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

    const [electronics, basketball] = await Promise.all([
      prisma.category.findUniqueOrThrow({ where: { slug: "electronics" } }),
      prisma.product.findUniqueOrThrow({ where: { slug: "pro-court-leather-ball" } }),
    ]);
    basketballId = basketball.id;

    const tempProd = await prisma.product.create({
      data: {
        sku: ITEM_SKU,
        slug: ITEM_SLUG,
        name: "P36 Order Test Item",
        description: "Temporary product used exclusively for Phase 3.6 tests.",
        priceCents: 10000,
        stockQuantity: 5,
        imageUrls: ["/images/prod_headphones.png"],
        categoryId: electronics.id,
      },
    });
    tempProdId = tempProd.id;
    createdProductIds.push(tempProdId);

    const raceProd = await prisma.product.create({
      data: {
        sku: RACE_SKU,
        slug: RACE_SLUG,
        name: "P36 Last Unit Item",
        description: "Temporary single-unit product for concurrency race testing.",
        priceCents: 5000,
        stockQuantity: 1,
        imageUrls: ["/images/prod_earbuds.png"],
        categoryId: electronics.id,
      },
    });
    raceProdId = raceProd.id;
    createdProductIds.push(raceProdId);
  });

  it("handles customer address CRUD, default switching, deletion, and ownership isolation", async () => {
    const a1 = await apiJson("/addresses", {
      method: "POST",
      body: {
        label: "Home",
        recipientName: "User A",
        line1: "100 Main St",
        city: "Austin",
        state: "TX",
        postalCode: "78701",
        countryCode: "US",
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(a1.res.status, 201);
    addrA1 = String((a1.data.address as Record<string, unknown>).id);
    assert.equal((a1.data.address as Record<string, unknown>).isDefault, true);

    const a2 = await apiJson("/addresses", {
      method: "POST",
      body: {
        label: "Office",
        recipientName: "User A",
        line1: "200 Work Ave",
        city: "Austin",
        state: "TX",
        postalCode: "78702",
        countryCode: "US",
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(a2.res.status, 201);
    addrA2 = String((a2.data.address as Record<string, unknown>).id);
    assert.equal((a2.data.address as Record<string, unknown>).isDefault, false);

    // Set second address as default; verify first is unset.
    const setDef = await apiJson(`/addresses/${addrA2}/default`, {
      method: "PATCH",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(setDef.res.status, 200);
    assert.equal((setDef.data.address as Record<string, unknown>).isDefault, true);

    const listA = await apiJson("/addresses", {
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    const defaults = (listA.data.items as Array<{ isDefault: boolean }>).filter((a) => a.isDefault);
    assert.equal(defaults.length, 1);

    // Update address.
    const updated = await apiJson(`/addresses/${addrA1}`, {
      method: "PATCH",
      body: { city: "Dallas" },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(updated.res.status, 200);
    assert.equal((updated.data.address as Record<string, unknown>).city, "Dallas");

    // Cross-user access denied (404).
    const crossGet = await apiJson(`/addresses/${addrA1}`, {
      cookies: { [env.JWT_COOKIE_NAME]: tokenB },
    });
    assert.equal(crossGet.res.status, 404);

    // Delete unreferenced address succeeds.
    const delA1 = await apiJson(`/addresses/${addrA1}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(delA1.res.status, 200);

    // Create User B address for race test later.
    const b1 = await apiJson("/addresses", {
      method: "POST",
      body: {
        label: "Home",
        recipientName: "User B",
        line1: "99 Market St",
        city: "Seattle",
        postalCode: "98101",
        countryCode: "US",
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenB },
    });
    assert.equal(b1.res.status, 201);
    addrB1 = String((b1.data.address as Record<string, unknown>).id);
  });

  it("validates checkout summary, rejects empty cart, invalid address, and out-of-stock", async () => {
    // Empty cart rejected (400).
    const empty = await apiJson("/checkout/validate", {
      method: "POST",
      body: { shippingAddressId: addrA2, deliveryMethod: "standard" },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(empty.res.status, 400);

    // Invalid address / cross-user address rejected (400).
    const badAddr = await apiJson("/checkout/validate", {
      method: "POST",
      body: { shippingAddressId: addrB1, deliveryMethod: "standard" },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(badAddr.res.status, 400);

    // Add 2 units of tempProd ($100 each = $200 >= $150 threshold -> free standard shipping).
    await apiJson("/cart/items", {
      method: "POST",
      body: { productId: tempProdId, quantity: 2, selectedColor: "black", selectedSize: "m" },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });

    const summary = await apiJson("/checkout/validate", {
      method: "POST",
      body: {
        shippingAddressId: addrA2,
        deliveryMethod: "standard",
        subtotalCents: 1,
        totalCents: 1,
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(summary.res.status, 200);
    const co = summary.data.checkout as Record<string, unknown>;
    assert.equal(co.subtotalCents, 20000);
    assert.equal(co.shippingCents, 0);
    assert.equal(co.taxCents, 0);
    assert.equal(co.discountCents, 0);
    assert.equal(co.totalCents, 20000);

    // Express shipping adds $10 surcharge on top of defaultShippingCents ($15 -> $25 = 2500 cents).
    const expressSummary = await apiJson("/checkout/validate", {
      method: "POST",
      body: { shippingAddressId: addrA2, deliveryMethod: "express" },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(expressSummary.res.status, 200);
    assert.equal((expressSummary.data.checkout as Record<string, unknown>).shippingCents, 2500);

    // If product price changes on server, checkout reflects current DB price.
    await prisma.product.update({
      where: { id: tempProdId },
      data: { priceCents: 12000 },
    });
    const repriced = await apiJson("/checkout/validate", {
      method: "POST",
      body: { shippingAddressId: addrA2, deliveryMethod: "standard" },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal((repriced.data.checkout as Record<string, unknown>).subtotalCents, 24000);
    await prisma.product.update({
      where: { id: tempProdId },
      data: { priceCents: 10000 },
    });

    // Out-of-stock basketball rejected if present in cart.
    await prisma.cartItem.create({
      data: { userId: createdUserIds[0]!, productId: basketballId, quantity: 1 },
    });
    const oosCheckout = await apiJson("/checkout/validate", {
      method: "POST",
      body: { shippingAddressId: addrA2, deliveryMethod: "standard" },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(oosCheckout.res.status, 409);
    await prisma.cartItem.deleteMany({
      where: { userId: createdUserIds[0]!, productId: basketballId },
    });
  });

  it("creates order atomically, preserves snapshots, clears cart, supports idempotency, and restores stock once on cancel", async () => {
    const idempKey = `idem-${RUN_ID}-order-1`;
    const created = await apiJson("/orders", {
      method: "POST",
      body: {
        shippingAddressId: addrA2,
        deliveryMethod: "standard",
        paymentMethod: "simulated_card",
        idempotencyKey: idempKey,
        totalCents: 1,
      },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(created.res.status, 201);
    assert.equal(created.data.idempotentReplay, false);

    const order = created.data.order as Record<string, unknown>;
    orderAId = String(order.id);
    createdOrderIds.push(orderAId);
    assert.equal(order.status, OrderStatus.pending);
    assert.equal(order.paymentStatus, PaymentStatus.pending);
    assert.equal(order.totalCents, 20000);
    assert.ok(order.shippingAddressSnapshot);

    const items = order.items as Array<Record<string, unknown>>;
    assert.equal(items.length, 1);
    assert.equal(items[0]?.sku, ITEM_SKU);
    assert.equal(items[0]?.variantLabel, "black · m");
    assert.equal(items[0]?.unitPriceCents, 10000);
    assert.equal(items[0]?.lineTotalCents, 20000);

    // Cart cleared.
    const cartAfter = await apiJson("/cart", {
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal((cartAfter.data.cart as Record<string, unknown>).itemCount, 0);

    // Stock deducted (5 -> 3).
    const prodAfter = await prisma.product.findUniqueOrThrow({ where: { id: tempProdId } });
    assert.equal(prodAfter.stockQuantity, 3);

    // Duplicate idempotency key returns existing order (200) without re-deducting.
    const replay = await apiJson("/orders", {
      method: "POST",
      body: { shippingAddressId: addrA2, idempotencyKey: idempKey },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(replay.res.status, 200);
    assert.equal(replay.data.idempotentReplay, true);
    assert.equal((replay.data.order as Record<string, unknown>).id, orderAId);

    // Referenced address cannot be deleted (409).
    const delAddrBlocked = await apiJson(`/addresses/${addrA2}`, {
      method: "DELETE",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(delAddrBlocked.res.status, 409);

    // User B cannot view or cancel User A's order (404).
    const crossView = await apiJson(`/orders/${orderAId}`, {
      cookies: { [env.JWT_COOKIE_NAME]: tokenB },
    });
    assert.equal(crossView.res.status, 404);

    // Cancel succeeds and restores stock exactly once (3 -> 5).
    const cancelled = await apiJson(`/orders/${orderAId}/cancel`, {
      method: "POST",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(cancelled.res.status, 200);
    assert.equal((cancelled.data.order as Record<string, unknown>).status, OrderStatus.cancelled);

    const prodRestored = await prisma.product.findUniqueOrThrow({ where: { id: tempProdId } });
    assert.equal(prodRestored.stockQuantity, 5);

    // Second cancel rejected (409) and stock stays at 5.
    const doubleCancel = await apiJson(`/orders/${orderAId}/cancel`, {
      method: "POST",
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(doubleCancel.res.status, 409);

    const prodStillRestored = await prisma.product.findUniqueOrThrow({ where: { id: tempProdId } });
    assert.equal(prodStillRestored.stockQuantity, 5);
  });

  it("prevents overselling when two customers race for the final unit", async () => {
    await apiJson("/cart/items", {
      method: "POST",
      body: { productId: raceProdId, quantity: 1 },
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    await apiJson("/cart/items", {
      method: "POST",
      body: { productId: raceProdId, quantity: 1 },
      cookies: { [env.JWT_COOKIE_NAME]: tokenB },
    });

    const [resA, resB] = await Promise.all([
      apiJson("/orders", {
        method: "POST",
        body: { shippingAddressId: addrA2, paymentMethod: "cod" },
        cookies: { [env.JWT_COOKIE_NAME]: tokenA },
      }),
      apiJson("/orders", {
        method: "POST",
        body: { shippingAddressId: addrB1, paymentMethod: "cod" },
        cookies: { [env.JWT_COOKIE_NAME]: tokenB },
      }),
    ]);

    const statuses = [resA.res.status, resB.res.status].sort();
    assert.deepEqual(statuses, [201, 409], "Exactly one customer must win the last unit");

    const raceProdAfter = await prisma.product.findUniqueOrThrow({ where: { id: raceProdId } });
    assert.equal(raceProdAfter.stockQuantity, 0, "Stock must never go negative");

    const winnerRes = resA.res.status === 201 ? resA : resB;
    const winnerOrderId = String((winnerRes.data.order as Record<string, unknown>).id);
    createdOrderIds.push(winnerOrderId);

    // Confirm only 1 order row exists for the race product.
    const countOrders = await prisma.orderItem.count({ where: { productId: raceProdId } });
    assert.equal(countOrders, 1);

    // Admin RBAC & lifecycle transition checks using winnerOrderId.
    const custDenied = await apiJson("/admin/orders", {
      cookies: { [env.JWT_COOKIE_NAME]: tokenA },
    });
    assert.equal(custDenied.res.status, 403);

    const adminList = await apiJson("/admin/orders?page=1&pageSize=10", {
      cookies: { [env.JWT_COOKIE_NAME]: adminToken },
    });
    assert.equal(adminList.res.status, 200);

    // Invalid jump pending -> delivered rejected (409).
    const invalidJump = await apiJson(`/admin/orders/${winnerOrderId}/status`, {
      method: "PATCH",
      body: { status: OrderStatus.delivered },
      cookies: { [env.JWT_COOKIE_NAME]: adminToken },
    });
    assert.equal(invalidJump.res.status, 409);

    // Valid transition pending -> processing accepted; paymentStatus remains pending.
    const validStep = await apiJson(`/admin/orders/${winnerOrderId}/status`, {
      method: "PATCH",
      body: { status: OrderStatus.processing, trackingNote: "Packing in demo warehouse." },
      cookies: { [env.JWT_COOKIE_NAME]: adminToken },
    });
    assert.equal(validStep.res.status, 200);
    const updatedOrder = validStep.data.order as Record<string, unknown>;
    assert.equal(updatedOrder.status, OrderStatus.processing);
    assert.equal(updatedOrder.paymentStatus, PaymentStatus.pending);
  });
});
