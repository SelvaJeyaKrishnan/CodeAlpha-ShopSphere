import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { DeliveryMethod, OrderStatus, UserRole } from "@prisma/client";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/lib/prisma.js";

const RUN_ID = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const ADMIN_EMAIL = `p45_admin_${RUN_ID}@example.com`;
const CUSTOMER_EMAIL = `p45_cust_${RUN_ID}@example.com`;
const TEST_PASS = "Phase45AdminTest!9";

const createdUserIds: string[] = [];
const createdOrderIds: string[] = [];
const createdProductIds: string[] = [];

let server: Server;
let baseUrl = "";
let adminCookie = "";
let customerCookie = "";
let customerId = "";
let originalSettings: {
  storeName: string;
  supportEmail: string;
  currency: string;
  defaultShippingCents: number;
  freeShippingThresholdCents: number;
  codEnabled: boolean;
} | null = null;

async function apiJson(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    cookie?: string;
  } = {},
) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.cookie) headers.Cookie = `${env.JWT_COOKIE_NAME}=${options.cookie}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const rawCookie = res.headers.getSetCookie?.() ?? [];
  let sessionCookie = "";
  for (const c of rawCookie) {
    const match = new RegExp(`^${env.JWT_COOKIE_NAME}=([^;]+)`).exec(c);
    if (match?.[1]) sessionCookie = match[1];
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, data, sessionCookie };
}

describe("Phase 4.5 Admin Customers, Analytics, Settings & Profile APIs", () => {
  before(async () => {
    const app = createApp();
    server = await new Promise<Server>((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const addr = server.address();
    if (!addr || typeof addr === "string") {
      throw new Error("Could not bind test server.");
    }
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;

    // Warm up Neon serverless compute if idle/cold-starting.
    let existingSettings = null;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        existingSettings = await prisma.storeSettings.findUnique({
          where: { id: "default" },
        });
        break;
      } catch (err) {
        if (attempt === 3) throw err;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    if (existingSettings) {
      originalSettings = {
        storeName: existingSettings.storeName,
        supportEmail: existingSettings.supportEmail,
        currency: existingSettings.currency,
        defaultShippingCents: existingSettings.defaultShippingCents,
        freeShippingThresholdCents: existingSettings.freeShippingThresholdCents,
        codEnabled: existingSettings.codEnabled,
      };
    }

    const adminReg = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "Phase45 Admin", email: ADMIN_EMAIL, password: TEST_PASS },
    });
    assert.equal(adminReg.status, 201);
    const adminId = String((adminReg.data.user as Record<string, unknown>).id);
    createdUserIds.push(adminId);
    await prisma.user.update({
      where: { id: adminId },
      data: { role: UserRole.store_admin },
    });
    const adminLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: ADMIN_EMAIL, password: TEST_PASS },
    });
    adminCookie = adminLogin.sessionCookie;

    const custReg = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: `Alpha Searchable ${RUN_ID}`, email: CUSTOMER_EMAIL, password: TEST_PASS },
    });
    assert.equal(custReg.status, 201);
    customerId = String((custReg.data.user as Record<string, unknown>).id);
    customerCookie = custReg.sessionCookie;
    createdUserIds.push(customerId);

    const cat = await prisma.category.findFirst({ select: { id: true } });
    assert.ok(cat);
    const prod = await prisma.product.create({
      data: {
        sku: `P45-TEST-${RUN_ID.slice(-5).toUpperCase()}`,
        name: `Phase45 Test Product ${RUN_ID}`,
        slug: `p45-test-${RUN_ID.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
        description: "Temporary product for Phase 4.5 analytics integration test.",
        priceCents: 10000,
        stockQuantity: 10,
        imageUrls: ["/images/prod_headphones.png"],
        categoryId: cat.id,
      },
    });
    createdProductIds.push(prod.id);

    // Create 1 eligible order ($100) and 1 cancelled order ($250 — must NOT count as revenue).
    const eligibleOrder = await prisma.order.create({
      data: {
        orderNumber: `P45-ELIG-${RUN_ID}`,
        userId: customerId,
        status: OrderStatus.delivered,
        deliveryMethod: DeliveryMethod.standard,
        subtotalCents: 10000,
        shippingCents: 0,
        totalCents: 10000,
        items: {
          create: {
            productId: prod.id,
            sku: prod.sku,
            productName: prod.name,
            unitPriceCents: 10000,
            quantity: 1,
            lineTotalCents: 10000,
          },
        },
      },
    });
    createdOrderIds.push(eligibleOrder.id);

    const cancelledOrder = await prisma.order.create({
      data: {
        orderNumber: `P45-CANC-${RUN_ID}`,
        userId: customerId,
        status: OrderStatus.cancelled,
        deliveryMethod: DeliveryMethod.standard,
        subtotalCents: 25000,
        shippingCents: 0,
        totalCents: 25000,
      },
    });
    createdOrderIds.push(cancelledOrder.id);
  });

  after(async () => {
    if (originalSettings) {
      await prisma.storeSettings
        .update({ where: { id: "default" }, data: originalSettings })
        .catch(() => {});
    }
    if (createdOrderIds.length > 0) {
      await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } }).catch(() => {});
    }
    if (createdProductIds.length > 0) {
      await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } }).catch(() => {});
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } }).catch(() => {});
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("blocks unauthenticated (401) and customer (403) access to all new admin routes", async () => {
    for (const [method, path, body] of [
      ["GET", "/admin/customers", undefined],
      ["GET", `/admin/customers/${customerId}`, undefined],
      ["GET", "/admin/analytics", undefined],
      ["GET", "/admin/settings", undefined],
      ["PATCH", "/admin/settings", { storeName: "Hack" }],
      ["PATCH", "/admin/profile", { fullName: "Hack" }],
    ] as const) {
      const unauth = await apiJson(path, { method, body });
      assert.equal(unauth.status, 401, `Expected 401 for unauth ${method} ${path}`);

      const cust = await apiJson(path, { method, body, cookie: customerCookie });
      assert.equal(cust.status, 403, `Expected 403 for customer ${method} ${path}`);
    }
  });

  it("lists customers with search, pagination, spend excluding cancelled orders, and no passwordHash", async () => {
    const res = await apiJson(`/admin/customers?page=1&pageSize=5&search=${encodeURIComponent(RUN_ID)}`, {
      cookie: adminCookie,
    });
    assert.equal(res.status, 200);
    const items = res.data.items as Array<Record<string, unknown>>;
    assert.equal(items.length, 1);
    const found = items[0]!;
    assert.equal(found.email, CUSTOMER_EMAIL);
    assert.equal(found.orderCount, 2);
    assert.equal(found.totalSpentCents, 10000);
    assert.equal("passwordHash" in found, false);

    const detail = await apiJson(`/admin/customers/${customerId}`, { cookie: adminCookie });
    assert.equal(detail.status, 200);
    const c = detail.data.customer as Record<string, unknown>;
    assert.equal(c.totalSpentCents, 10000);
    assert.equal((c.recentOrders as unknown[]).length, 2);
    assert.equal("passwordHash" in c, false);
  });

  it("returns real analytics excluding cancelled orders from revenue", async () => {
    const res = await apiJson("/admin/analytics?days=30", { cookie: adminCookie });
    assert.equal(res.status, 200);
    const analytics = res.data.analytics as {
      totals: { totalCustomers: number; totalOrders: number; eligibleOrdersCount: number; revenueCents: number };
      orderStatusBreakdown: Record<string, number>;
      bestSellingProducts: Array<{ productName: string; unitsSold: number }>;
    };
    assert.ok(analytics.totals.totalCustomers >= 1);
    assert.ok(analytics.totals.totalOrders >= 2);
    assert.ok(analytics.totals.revenueCents >= 10000);
    assert.ok(analytics.orderStatusBreakdown.cancelled >= 1);
    assert.ok(analytics.orderStatusBreakdown.delivered >= 1);
    assert.ok(analytics.bestSellingProducts.some((p) => p.productName.includes(RUN_ID)));
  });

  it("persists StoreSettings updates cleanly", async () => {
    const patch = await apiJson("/admin/settings", {
      method: "PATCH",
      cookie: adminCookie,
      body: { storeName: "ShopSphere QA Temp", codEnabled: false },
    });
    assert.equal(patch.status, 200);
    const settings = patch.data.settings as Record<string, unknown>;
    assert.equal(settings.storeName, "ShopSphere QA Temp");
    assert.equal(settings.codEnabled, false);

    const get = await apiJson("/admin/settings", { cookie: adminCookie });
    assert.equal(get.status, 200);
    assert.equal((get.data.settings as Record<string, unknown>).storeName, "ShopSphere QA Temp");
  });

  it("updates permitted admin profile fields and rejects role escalation", async () => {
    const escalated = await apiJson("/admin/profile", {
      method: "PATCH",
      cookie: adminCookie,
      body: { fullName: "Attempt Escalate", role: "customer" },
    });
    assert.equal(escalated.status, 400);

    const ok = await apiJson("/admin/profile", {
      method: "PATCH",
      cookie: adminCookie,
      body: { fullName: "Updated Phase45 Admin", phone: "+1 415 555 0101" },
    });
    assert.equal(ok.status, 200);
    const user = ok.data.user as Record<string, unknown>;
    assert.equal(user.fullName, "Updated Phase45 Admin");
    assert.equal(user.role, UserRole.store_admin);
    assert.equal("passwordHash" in user, false);
  });
});
