import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { UserRole } from "@prisma/client";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { env, requireJwtSecret } from "../src/config/env.js";
import {
  resetPasswordResetMailer,
  setPasswordResetMailer,
} from "../src/lib/auth-mailer.js";
import { prisma } from "../src/lib/prisma.js";
import { hashOpaqueToken } from "../src/lib/tokens.js";
import { resetAllRateLimiters } from "../src/middleware/rate-limit.js";

const RUN_ID = randomUUID().slice(0, 8);
const CUSTOMER_EMAIL = `phase33-${RUN_ID}-customer@example.test`;
const ADMIN_EMAIL = `phase33-${RUN_ID}-admin@example.test`;
const DISABLED_EMAIL = `phase33-${RUN_ID}-disabled@example.test`;
const DELETED_EMAIL = `phase33-${RUN_ID}-deleted@example.test`;
const UNKNOWN_EMAIL = `phase33-${RUN_ID}-unknown@example.test`;
const INITIAL_PASSWORD = "Strong#Password1!";
const UPDATED_PASSWORD = "Updated#Password2!";

let server: Server;
let baseUrl = "";
const createdUserIds: string[] = [];
const capturedResetTokens = new Map<string, string>();

function parseSetCookies(res: Response): Record<string, string> {
  const raw = res.headers.getSetCookie?.() ?? [];
  const map: Record<string, string> = {};
  for (const header of raw) {
    const first = header.split(";")[0];
    if (!first) continue;
    const eq = first.indexOf("=");
    if (eq === -1) continue;
    const name = first.slice(0, eq).trim();
    const val = first.slice(eq + 1).trim();
    map[name] = val;
  }
  return map;
}

function getRawSetCookieHeaders(res: Response): string[] {
  return res.headers.getSetCookie?.() ?? [];
}

function cookieHeader(cookies: Record<string, string | undefined>): string {
  return Object.entries(cookies)
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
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
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.cookies) {
    const hdr = cookieHeader(options.cookies);
    if (hdr) headers.Cookie = hdr;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json()) as Record<string, unknown>;
  return { res, data, cookies: parseSetCookies(res), rawCookies: getRawSetCookieHeaders(res) };
}

before(async () => {
  resetAllRateLimiters();
  setPasswordResetMailer({
    async sendPasswordReset(message) {
      capturedResetTokens.set(message.to, message.token);
    },
  });

  const app = createApp();
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  const addr = server.address();
  assert(addr && typeof addr === "object", "Expected TCP server address");
  baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
});

after(async () => {
  resetPasswordResetMailer();
  resetAllRateLimiters();

  if (createdUserIds.length > 0) {
    // Only delete synthetic test users created during this run; cascade cleans their tokens/sessions.
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

describe("Phase 3.3 Authentication & RBAC Integration", () => {
  let customerAccess = "";
  let customerRefresh = "";
  let customerUserId = "";
  let adminAccess = "";

  it("rejects invalid email, weak password, and missing required fields on register", async () => {
    const badEmail = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "Test User", email: "not-an-email", password: INITIAL_PASSWORD },
    });
    assert.equal(badEmail.res.status, 400);

    const weakPassword = await apiJson("/auth/register", {
      method: "POST",
      body: { fullName: "Test User", email: `weak-${RUN_ID}@example.test`, password: "abc" },
    });
    assert.equal(weakPassword.res.status, 400);

    const missingFields = await apiJson("/auth/register", {
      method: "POST",
      body: { email: `missing-${RUN_ID}@example.test` },
    });
    assert.equal(missingFields.res.status, 400);
  });

  it("registers customer safely, normalizes email, ignores role injection, and omits sensitive fields", async () => {
    const reg = await apiJson("/auth/register", {
      method: "POST",
      body: {
        name: "Phase33 Customer",
        email: `  ${CUSTOMER_EMAIL.toUpperCase()}  `,
        password: INITIAL_PASSWORD,
        role: "store_admin",
        isActive: false,
      },
    });

    assert.equal(reg.res.status, 201);
    const user = reg.data.user as Record<string, unknown>;
    assert.equal(user.email, CUSTOMER_EMAIL);
    assert.equal(user.name, "Phase33 Customer");
    assert.equal(user.role, UserRole.customer);
    assert.equal("passwordHash" in user, false);
    assert.equal("password" in user, false);

    customerUserId = String(user.id);
    createdUserIds.push(customerUserId);

    // Ensure cookies are HTTP-only and properly scoped.
    const accessHdr = reg.rawCookies.find((h) => h.startsWith(`${env.JWT_COOKIE_NAME}=`));
    const refreshHdr = reg.rawCookies.find((h) =>
      h.startsWith(`${env.JWT_REFRESH_COOKIE_NAME}=`),
    );
    assert(accessHdr?.includes("HttpOnly"));
    assert(accessHdr?.includes("Path=/"));
    assert(refreshHdr?.includes("HttpOnly"));
    assert(refreshHdr?.includes("Path=/api/v1/auth"));

    customerAccess = reg.cookies[env.JWT_COOKIE_NAME] ?? "";
    customerRefresh = reg.cookies[env.JWT_REFRESH_COOKIE_NAME] ?? "";
    assert.ok(customerAccess);
    assert.ok(customerRefresh);
  });

  it("rejects duplicate email registration with 409", async () => {
    const dup = await apiJson("/auth/register", {
      method: "POST",
      body: {
        fullName: "Duplicate User",
        email: CUSTOMER_EMAIL,
        password: INITIAL_PASSWORD,
      },
    });
    assert.equal(dup.res.status, 409);
  });

  it("handles login success, wrong password, unknown email, and disabled account with generic 401", async () => {
    const ok = await apiJson("/auth/login", {
      method: "POST",
      body: { email: CUSTOMER_EMAIL, password: INITIAL_PASSWORD },
    });
    assert.equal(ok.res.status, 200);
    assert.equal("passwordHash" in (ok.data.user as Record<string, unknown>), false);
    customerAccess = ok.cookies[env.JWT_COOKIE_NAME] ?? "";
    customerRefresh = ok.cookies[env.JWT_REFRESH_COOKIE_NAME] ?? "";

    const wrongPw = await apiJson("/auth/login", {
      method: "POST",
      body: { email: CUSTOMER_EMAIL, password: "Wrong#Password9!" },
    });
    assert.equal(wrongPw.res.status, 401);

    const unknown = await apiJson("/auth/login", {
      method: "POST",
      body: { email: UNKNOWN_EMAIL, password: INITIAL_PASSWORD },
    });
    assert.equal(unknown.res.status, 401);
    assert.equal(wrongPw.data.error, unknown.data.error);

    // Register & disable account, verify login rejected generically.
    const disabledReg = await apiJson("/auth/register", {
      method: "POST",
      body: {
        fullName: "Disabled User",
        email: DISABLED_EMAIL,
        password: INITIAL_PASSWORD,
      },
    });
    assert.equal(disabledReg.res.status, 201);
    const disabledId = String((disabledReg.data.user as Record<string, unknown>).id);
    createdUserIds.push(disabledId);

    await prisma.user.update({
      where: { id: disabledId },
      data: { isActive: false },
    });

    const disabledLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: DISABLED_EMAIL, password: INITIAL_PASSWORD },
    });
    assert.equal(disabledLogin.res.status, 401);
    assert.equal(disabledLogin.data.error, unknown.data.error);
  });

  it("enforces /auth/me for valid, missing, malformed, expired, and deleted-user tokens", async () => {
    const valid = await apiJson("/auth/me", {
      cookies: { [env.JWT_COOKIE_NAME]: customerAccess },
    });
    assert.equal(valid.res.status, 200);
    const user = valid.data.user as Record<string, unknown>;
    assert.equal(user.id, customerUserId);
    assert.equal(user.role, UserRole.customer);
    assert.equal("passwordHash" in user, false);

    const missing = await apiJson("/auth/me");
    assert.equal(missing.res.status, 401);

    const malformed = await apiJson("/auth/me", {
      cookies: { [env.JWT_COOKIE_NAME]: "not.a.valid.jwt" },
    });
    assert.equal(malformed.res.status, 401);

    const expiredToken = jwt.sign(
      { sub: customerUserId, email: CUSTOMER_EMAIL, role: UserRole.customer },
      requireJwtSecret(),
      { algorithm: "HS256", expiresIn: "-10s" },
    );
    const expired = await apiJson("/auth/me", {
      cookies: { [env.JWT_COOKIE_NAME]: expiredToken },
    });
    assert.equal(expired.res.status, 401);

    // Deleted user token must be rejected.
    const delReg = await apiJson("/auth/register", {
      method: "POST",
      body: {
        fullName: "To Be Deleted",
        email: DELETED_EMAIL,
        password: INITIAL_PASSWORD,
      },
    });
    assert.equal(delReg.res.status, 201);
    const delId = String((delReg.data.user as Record<string, unknown>).id);
    const delAccess = delReg.cookies[env.JWT_COOKIE_NAME] ?? "";
    await prisma.user.delete({ where: { id: delId } });

    const deletedMe = await apiJson("/auth/me", {
      cookies: { [env.JWT_COOKIE_NAME]: delAccess },
    });
    assert.equal(deletedMe.res.status, 401);
  });

  it("rotates refresh tokens, detects token reuse and revokes session family, and clears on logout", async () => {
    const oldRefresh = customerRefresh;

    const refreshed = await apiJson("/auth/refresh", {
      method: "POST",
      cookies: { [env.JWT_REFRESH_COOKIE_NAME]: oldRefresh },
    });
    assert.equal(refreshed.res.status, 200);
    const newAccess = refreshed.cookies[env.JWT_COOKIE_NAME] ?? "";
    const newRefresh = refreshed.cookies[env.JWT_REFRESH_COOKIE_NAME] ?? "";
    assert.ok(newAccess);
    assert.ok(newRefresh);
    assert.notEqual(newRefresh, oldRefresh);

    // Replaying the old rotated refresh token must fail AND revoke the whole family (including newRefresh).
    const reused = await apiJson("/auth/refresh", {
      method: "POST",
      cookies: { [env.JWT_REFRESH_COOKIE_NAME]: oldRefresh },
    });
    assert.equal(reused.res.status, 401);

    const familyKilled = await apiJson("/auth/refresh", {
      method: "POST",
      cookies: { [env.JWT_REFRESH_COOKIE_NAME]: newRefresh },
    });
    assert.equal(familyKilled.res.status, 401);

    // Fresh login + logout invalidates session and clears cookies.
    const freshLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: CUSTOMER_EMAIL, password: INITIAL_PASSWORD },
    });
    assert.equal(freshLogin.res.status, 200);
    const freshRefresh = freshLogin.cookies[env.JWT_REFRESH_COOKIE_NAME] ?? "";

    const logout = await apiJson("/auth/logout", {
      method: "POST",
      cookies: {
        [env.JWT_COOKIE_NAME]: freshLogin.cookies[env.JWT_COOKIE_NAME],
        [env.JWT_REFRESH_COOKIE_NAME]: freshRefresh,
      },
    });
    assert.equal(logout.res.status, 200);

    const afterLogoutRefresh = await apiJson("/auth/refresh", {
      method: "POST",
      cookies: { [env.JWT_REFRESH_COOKIE_NAME]: freshRefresh },
    });
    assert.equal(afterLogoutRefresh.res.status, 401);
  });

  it("enforces RBAC on customer and admin protected routes", async () => {
    const custOnCustomer = await apiJson("/auth/protected/customer", {
      cookies: { [env.JWT_COOKIE_NAME]: customerAccess },
    });
    assert.equal(custOnCustomer.res.status, 200);

    const custOnAdmin = await apiJson("/auth/protected/admin", {
      cookies: { [env.JWT_COOKIE_NAME]: customerAccess },
    });
    assert.equal(custOnAdmin.res.status, 403);

    const unauthOnAdmin = await apiJson("/auth/protected/admin");
    assert.equal(unauthOnAdmin.res.status, 401);

    // Promote a controlled synthetic test account to store_admin directly in DB (never via registration).
    const adminReg = await apiJson("/auth/register", {
      method: "POST",
      body: {
        fullName: "Phase33 Admin",
        email: ADMIN_EMAIL,
        password: INITIAL_PASSWORD,
      },
    });
    assert.equal(adminReg.res.status, 201);
    const adminId = String((adminReg.data.user as Record<string, unknown>).id);
    createdUserIds.push(adminId);

    await prisma.user.update({
      where: { id: adminId },
      data: { role: UserRole.store_admin },
    });

    // Even with an older customer-scoped JWT, middleware derives role from DB.
    const adminLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: ADMIN_EMAIL, password: INITIAL_PASSWORD },
    });
    assert.equal(adminLogin.res.status, 200);
    adminAccess = adminLogin.cookies[env.JWT_COOKIE_NAME] ?? "";

    const adminOnAdmin = await apiJson("/auth/protected/admin", {
      cookies: { [env.JWT_COOKIE_NAME]: adminAccess },
    });
    assert.equal(adminOnAdmin.res.status, 200);
    assert.equal(adminOnAdmin.data.role, UserRole.store_admin);
  });

  it("handles forgot-password, hashed storage, invalid/expired/reused tokens, reset, and session invalidation", async () => {
    resetAllRateLimiters();

    // Start a fresh customer login session that must be revoked after password reset.
    const preResetLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: CUSTOMER_EMAIL, password: INITIAL_PASSWORD },
    });
    assert.equal(preResetLogin.res.status, 200);
    const preResetRefresh = preResetLogin.cookies[env.JWT_REFRESH_COOKIE_NAME] ?? "";

    const unknownForgot = await apiJson("/auth/forgot-password", {
      method: "POST",
      body: { email: UNKNOWN_EMAIL },
    });
    assert.equal(unknownForgot.res.status, 200);
    assert.equal(unknownForgot.data.emailDeliveryConfigured, false);

    const validForgot = await apiJson("/auth/forgot-password", {
      method: "POST",
      body: { email: CUSTOMER_EMAIL },
    });
    assert.equal(validForgot.res.status, 200);
    assert.equal(validForgot.data.message, unknownForgot.data.message);

    const rawResetToken = capturedResetTokens.get(CUSTOMER_EMAIL);
    assert(rawResetToken && rawResetToken.length >= 32, "Expected reset token captured by test mailer");

    // Verify only the SHA-256 hash is stored in DB (never raw token).
    const storedByRaw = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: rawResetToken },
    });
    assert.equal(storedByRaw, null);
    const storedByHash = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashOpaqueToken(rawResetToken) },
    });
    assert.ok(storedByHash);

    // Invalid token rejected.
    const invalidReset = await apiJson("/auth/reset-password", {
      method: "POST",
      body: { token: "invalid-token-value-1234567890", password: UPDATED_PASSWORD },
    });
    assert.equal(invalidReset.res.status, 400);

    // Expired token rejected.
    await prisma.passwordResetToken.update({
      where: { id: storedByHash.id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });
    const expiredReset = await apiJson("/auth/reset-password", {
      method: "POST",
      body: { token: rawResetToken, password: UPDATED_PASSWORD },
    });
    assert.equal(expiredReset.res.status, 400);

    // Request a fresh reset token and perform valid reset.
    const forgotAgain = await apiJson("/auth/forgot-password", {
      method: "POST",
      body: { email: CUSTOMER_EMAIL },
    });
    assert.equal(forgotAgain.res.status, 200);
    const freshResetToken = capturedResetTokens.get(CUSTOMER_EMAIL) ?? "";
    assert.notEqual(freshResetToken, rawResetToken);

    const resetOk = await apiJson("/auth/reset-password", {
      method: "POST",
      body: { token: freshResetToken, password: UPDATED_PASSWORD },
    });
    assert.equal(resetOk.res.status, 200);

    // Reused token rejected.
    const reusedReset = await apiJson("/auth/reset-password", {
      method: "POST",
      body: { token: freshResetToken, password: "Another#Password3!" },
    });
    assert.equal(reusedReset.res.status, 400);

    // Pre-reset refresh session revoked.
    const revokedRefresh = await apiJson("/auth/refresh", {
      method: "POST",
      cookies: { [env.JWT_REFRESH_COOKIE_NAME]: preResetRefresh },
    });
    assert.equal(revokedRefresh.res.status, 401);

    // Old password rejected, new password accepted.
    const oldPwLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: CUSTOMER_EMAIL, password: INITIAL_PASSWORD },
    });
    assert.equal(oldPwLogin.res.status, 401);

    const newPwLogin = await apiJson("/auth/login", {
      method: "POST",
      body: { email: CUSTOMER_EMAIL, password: UPDATED_PASSWORD },
    });
    assert.equal(newPwLogin.res.status, 200);
  });

  it("enforces rate limiting (429 + Retry-After) on password recovery", async () => {
    resetAllRateLimiters();
    for (let i = 0; i < 5; i += 1) {
      const res = await apiJson("/auth/forgot-password", {
        method: "POST",
        body: { email: UNKNOWN_EMAIL },
      });
      assert.equal(res.res.status, 200);
    }
    const limited = await apiJson("/auth/forgot-password", {
      method: "POST",
      body: { email: UNKNOWN_EMAIL },
    });
    assert.equal(limited.res.status, 429);
    assert.ok(limited.res.headers.get("retry-after"));
  });
});
