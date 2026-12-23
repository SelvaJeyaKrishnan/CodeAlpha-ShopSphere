import type { NextFunction, Request, Response } from "express";

export interface RateLimiterOptions {
  /** Logical bucket namespace so endpoints maintain independent counters. */
  keyPrefix: string;
  /** Time window in milliseconds. */
  windowMs: number;
  /** Maximum requests allowed per IP within the window. */
  max: number;
  /** Safe error message returned on HTTP 429. */
  message?: string;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

const stores = new Map<string, Map<string, BucketEntry>>();

let cleanupInterval: NodeJS.Timeout | undefined;

function ensureCleanupTimer(): void {
  if (cleanupInterval) return;
  cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const store of stores.values()) {
      for (const [key, entry] of store.entries()) {
        if (entry.resetAt <= now) {
          store.delete(key);
        }
      }
    }
  }, 60_000);
  cleanupInterval.unref();
}

/**
 * Clears all in-memory rate-limit counters (useful for deterministic automated tests).
 */
export function resetAllRateLimiters(): void {
  for (const store of stores.values()) {
    store.clear();
  }
}

/**
 * Zero-dependency fixed-window IP rate limiter.
 * Note: for multi-instance production deployments, replace with a shared Redis store.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const {
    keyPrefix,
    windowMs,
    max,
    message = "Too many requests. Please wait before trying again.",
  } = options;

  let store = stores.get(keyPrefix);
  if (!store) {
    store = new Map<string, BucketEntry>();
    stores.set(keyPrefix, store);
  }
  ensureCleanupTimer();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const existing = store.get(clientIp);

    if (!existing || existing.resetAt <= now) {
      const resetAt = now + windowMs;
      store.set(clientIp, { count: 1, resetAt });
      res.setHeader("X-RateLimit-Limit", String(max));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - 1)));
      res.setHeader("X-RateLimit-Reset", String(Math.ceil(resetAt / 1000)));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, max - existing.count);
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(existing.resetAt / 1000)));

    if (existing.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({ error: message });
      return;
    }

    next();
  };
}
