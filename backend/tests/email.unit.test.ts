import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  env,
  isEmailDeliveryConfigured,
  requireEmailConfig,
} from "../src/config/env.js";
import {
  buildPasswordResetEmailContent,
  resetResendClient,
  sendPasswordResetEmail,
  setResendClient,
} from "../src/services/email.service.js";

const ORIGINAL_RESEND_KEY = env.RESEND_API_KEY;
const ORIGINAL_EMAIL_FROM = env.EMAIL_FROM;
const ORIGINAL_FRONTEND_URL = env.FRONTEND_APP_URL;
const ORIGINAL_NODE_ENV = env.NODE_ENV;

function restoreEnv(): void {
  const mutableEnv = env as {
    RESEND_API_KEY: string | undefined;
    EMAIL_FROM: string | undefined;
    FRONTEND_APP_URL: string | undefined;
    NODE_ENV: "development" | "test" | "production";
  };
  mutableEnv.RESEND_API_KEY = ORIGINAL_RESEND_KEY;
  mutableEnv.EMAIL_FROM = ORIGINAL_EMAIL_FROM;
  mutableEnv.FRONTEND_APP_URL = ORIGINAL_FRONTEND_URL;
  mutableEnv.NODE_ENV = ORIGINAL_NODE_ENV;
}

function setTestEmailEnv(overrides: {
  RESEND_API_KEY?: string | undefined;
  EMAIL_FROM?: string | undefined;
  FRONTEND_APP_URL?: string | undefined;
  NODE_ENV?: "development" | "test" | "production";
}): void {
  const mutableEnv = env as {
    RESEND_API_KEY: string | undefined;
    EMAIL_FROM: string | undefined;
    FRONTEND_APP_URL: string | undefined;
    NODE_ENV: "development" | "test" | "production";
  };
  if ("RESEND_API_KEY" in overrides) mutableEnv.RESEND_API_KEY = overrides.RESEND_API_KEY;
  if ("EMAIL_FROM" in overrides) mutableEnv.EMAIL_FROM = overrides.EMAIL_FROM;
  if ("FRONTEND_APP_URL" in overrides) mutableEnv.FRONTEND_APP_URL = overrides.FRONTEND_APP_URL;
  if ("NODE_ENV" in overrides && overrides.NODE_ENV) mutableEnv.NODE_ENV = overrides.NODE_ENV;
}

describe("Phase 4.4 Resend Password Reset Email Service", () => {
  afterEach(() => {
    resetResendClient();
    restoreEnv();
  });

  it("builds HTML and plain-text reset email matching configured frontend URL and expiry", () => {
    const token = "mock-token-value-1234567890";
    const content = buildPasswordResetEmailContent({
      frontendAppUrl: "https://shop.example.com/",
      token,
      expiresInMinutes: 30,
    });

    assert.equal(content.resetUrl, `https://shop.example.com/auth/reset-password?token=${token}`);
    assert.ok(content.html.includes(content.resetUrl));
    assert.ok(content.html.includes("30 minutes"));
    assert.ok(content.html.includes("SHOPSPHERE"));
    assert.ok(content.html.includes("ignore this email"));
    assert.ok(content.text.includes(content.resetUrl));
    assert.ok(content.text.includes("30 minutes"));
  });

  it("sends email via Resend with exact recipient, sender, HTML, and plain-text body", async () => {
    setTestEmailEnv({
      RESEND_API_KEY: "re_test_mock_key_do_not_use",
      EMAIL_FROM: "ShopSphere <no-reply@shop.example.com>",
      FRONTEND_APP_URL: "https://shop.example.com",
      NODE_ENV: "test",
    });

    const sent: Array<{
      from: string;
      to: string;
      subject: string;
      html: string;
      text: string;
    }> = [];

    setResendClient({
      emails: {
        async send(payload) {
          sent.push(payload);
          return { data: { id: "msg_mock_123" }, error: null };
        },
      },
    });

    const rawToken = "unit-test-reset-token-abc";
    const expiresAt = new Date(Date.now() + 30 * 60_000);

    await sendPasswordResetEmail({
      to: "customer@example.com",
      token: rawToken,
      expiresAt,
    });

    assert.equal(sent.length, 1);
    assert.equal(sent[0]?.from, "ShopSphere <no-reply@shop.example.com>");
    assert.equal(sent[0]?.to, "customer@example.com");
    assert.equal(sent[0]?.subject, "Reset your ShopSphere password");
    assert.ok(
      sent[0]?.html.includes(
        `https://shop.example.com/auth/reset-password?token=${rawToken}`,
      ),
    );
    assert.ok(
      sent[0]?.text.includes(
        `https://shop.example.com/auth/reset-password?token=${rawToken}`,
      ),
    );
  });

  it("reports missing configuration cleanly and throws without leaking secrets", () => {
    setTestEmailEnv({
      RESEND_API_KEY: undefined,
      EMAIL_FROM: undefined,
      FRONTEND_APP_URL: undefined,
      NODE_ENV: "test",
    });

    assert.equal(isEmailDeliveryConfigured(), false);
    assert.throws(
      () => requireEmailConfig(),
      /Missing required email environment variables: RESEND_API_KEY, EMAIL_FROM, FRONTEND_APP_URL/,
    );
  });

  it("rejects localhost FRONTEND_APP_URL in production", () => {
    setTestEmailEnv({
      RESEND_API_KEY: "re_test_mock_key",
      EMAIL_FROM: "ShopSphere <no-reply@shop.example.com>",
      FRONTEND_APP_URL: "http://localhost:3000",
      NODE_ENV: "production",
    });

    assert.equal(isEmailDeliveryConfigured(), false);
    assert.throws(
      () => requireEmailConfig(),
      /FRONTEND_APP_URL must not point to localhost in production/,
    );
  });

  it("handles Resend provider errors with a sanitized message that never leaks the token", async () => {
    setTestEmailEnv({
      RESEND_API_KEY: "re_test_mock_key",
      EMAIL_FROM: "ShopSphere <no-reply@shop.example.com>",
      FRONTEND_APP_URL: "https://shop.example.com",
      NODE_ENV: "test",
    });

    const rawToken = "super-secret-raw-reset-token";

    setResendClient({
      emails: {
        async send() {
          return {
            data: null,
            error: {
              name: "validation_error",
              statusCode: 422,
              message: "Domain not verified",
            },
          };
        },
      },
    });

    await assert.rejects(
      () =>
        sendPasswordResetEmail({
          to: "customer@example.com",
          token: rawToken,
          expiresAt: new Date(Date.now() + 30 * 60_000),
        }),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.equal(err.message, "Unable to send password reset email.");
        assert.ok(!err.message.includes(rawToken));
        return true;
      },
    );
  });
});
