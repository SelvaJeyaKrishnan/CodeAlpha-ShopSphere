import "dotenv/config";
import { z } from "zod";

function isPostgresConnectionUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "postgresql:" || parsed.protocol === "postgres:";
  } catch {
    return false;
  }
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isLocalhostUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

const postgresUrlSchema = z
  .string()
  .min(1)
  .refine(isPostgresConnectionUrl, {
    message: "Must be a valid PostgreSQL connection URL (postgresql:// or postgres://).",
  });

const httpUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine(isHttpUrl, {
    message: "Must be a valid http:// or https:// URL.",
  });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().max(65535).default(5000),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:3000"),
  TRUST_PROXY: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  DATABASE_URL: postgresUrlSchema.optional(),
  DIRECT_URL: postgresUrlSchema.optional(),
  JWT_ACCESS_SECRET: z.string().min(32).optional(),
  JWT_ACCESS_EXPIRES_IN: z.string().min(1).default("15m"),
  JWT_COOKIE_NAME: z.string().min(1).default("shopsphere_session"),
  JWT_REFRESH_COOKIE_NAME: z.string().min(1).default("shopsphere_refresh"),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  PASSWORD_RESET_TOKEN_TTL_MINUTES: z.coerce.number().int().min(5).max(120).default(30),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  COOKIE_SAME_SITE: z.enum(["strict", "lax", "none"]).default("lax"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  RESEND_API_KEY: z.string().trim().min(1).optional(),
  EMAIL_FROM: z.string().trim().min(3).optional(),
  FRONTEND_APP_URL: httpUrlSchema.optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const invalidKeys = Object.keys(parsed.error.flatten().fieldErrors);
  console.error("Invalid backend environment variable keys:", invalidKeys);
  throw new Error(
    "Environment validation failed. Check backend/.env against backend/.env.example.",
  );
}

export const env = parsed.data;

export function requireDatabaseUrl(): string {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required but not configured in the environment.");
  }
  return env.DATABASE_URL;
}

export function requireDirectUrl(): string {
  if (!env.DIRECT_URL) {
    throw new Error("DIRECT_URL is required for Prisma migrations but not configured.");
  }
  return env.DIRECT_URL;
}

export function requireJwtSecret(): string {
  if (!env.JWT_ACCESS_SECRET) {
    throw new Error(
      "JWT_ACCESS_SECRET is required (minimum 32 characters) and must not be hardcoded.",
    );
  }
  return env.JWT_ACCESS_SECRET;
}

export interface EmailConfig {
  apiKey: string;
  from: string;
  frontendAppUrl: string;
}

/**
 * Returns true only when all required Resend settings are present and,
 * in production, FRONTEND_APP_URL is not pointing at localhost.
 */
export function isEmailDeliveryConfigured(): boolean {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM || !env.FRONTEND_APP_URL) {
    return false;
  }
  if (env.NODE_ENV === "production" && isLocalhostUrl(env.FRONTEND_APP_URL)) {
    return false;
  }
  return true;
}

export function requireEmailConfig(): EmailConfig {
  const missing: string[] = [];
  if (!env.RESEND_API_KEY) missing.push("RESEND_API_KEY");
  if (!env.EMAIL_FROM) missing.push("EMAIL_FROM");
  if (!env.FRONTEND_APP_URL) missing.push("FRONTEND_APP_URL");

  if (missing.length > 0) {
    throw new Error(
      `Missing required email environment variables: ${missing.join(", ")}.`,
    );
  }

  const frontendAppUrl = env.FRONTEND_APP_URL!.replace(/\/+$/, "");
  if (env.NODE_ENV === "production" && isLocalhostUrl(frontendAppUrl)) {
    throw new Error(
      "FRONTEND_APP_URL must not point to localhost in production.",
    );
  }

  return {
    apiKey: env.RESEND_API_KEY!,
    from: env.EMAIL_FROM!,
    frontendAppUrl,
  };
}
