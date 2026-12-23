import type { CookieOptions, Response } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { env, requireJwtSecret } from "../config/env.js";

const VALID_ROLES = new Set<string>(Object.values(UserRole));

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

function parseDurationMs(duration: string, fallbackMs: number): number {
  const match = /^(\d+)\s*([smhd])$/i.exec(duration.trim());
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2]?.toLowerCase();
  if (!Number.isFinite(amount) || amount <= 0) return fallbackMs;
  switch (unit) {
    case "s":
      return amount * 1000;
    case "m":
      return amount * 60 * 1000;
    case "h":
      return amount * 60 * 60 * 1000;
    case "d":
      return amount * 24 * 60 * 60 * 1000;
    default:
      return fallbackMs;
  }
}

export function getAccessTokenMaxAgeMs(): number {
  return parseDurationMs(env.JWT_ACCESS_EXPIRES_IN, 15 * 60 * 1000);
}

export function getRefreshTokenMaxAgeMs(): number {
  return env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    algorithm: "HS256",
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, requireJwtSecret(), options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, requireJwtSecret(), {
    algorithms: ["HS256"],
  });
  if (typeof decoded !== "object" || decoded === null) {
    throw new Error("Invalid access token payload.");
  }

  const record = decoded as Record<string, unknown>;
  if (
    typeof record.sub !== "string" ||
    record.sub.length === 0 ||
    typeof record.email !== "string" ||
    record.email.length === 0 ||
    typeof record.role !== "string" ||
    !VALID_ROLES.has(record.role)
  ) {
    throw new Error("Invalid access token payload.");
  }

  return {
    sub: record.sub,
    email: record.email,
    role: record.role as UserRole,
  };
}

function getBaseCookieOptions(path: string): CookieOptions {
  const secure =
    env.COOKIE_SECURE ||
    env.NODE_ENV === "production" ||
    env.COOKIE_SAME_SITE === "none";

  return {
    httpOnly: true,
    secure,
    sameSite: env.COOKIE_SAME_SITE,
    path,
  };
}

export function getAuthCookieOptions(): CookieOptions {
  return {
    ...getBaseCookieOptions("/"),
    maxAge: getAccessTokenMaxAgeMs(),
  };
}

export function getRefreshCookieOptions(): CookieOptions {
  return {
    ...getBaseCookieOptions("/api/v1/auth"),
    maxAge: getRefreshTokenMaxAgeMs(),
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(env.JWT_COOKIE_NAME, token, getAuthCookieOptions());
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(env.JWT_COOKIE_NAME, getBaseCookieOptions("/"));
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(env.JWT_REFRESH_COOKIE_NAME, token, getRefreshCookieOptions());
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(env.JWT_REFRESH_COOKIE_NAME, getBaseCookieOptions("/api/v1/auth"));
}

export function clearAllAuthCookies(res: Response): void {
  clearAuthCookie(res);
  clearRefreshCookie(res);
}
