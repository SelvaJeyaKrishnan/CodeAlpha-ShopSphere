import { PrismaClient } from "@prisma/client";
import { env } from "../config/env.js";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Singleton PrismaClient reused across dev hot-reloads and warm Vercel
 * serverless invocations. Never disconnected per request.
 * Uses Neon pooled `DATABASE_URL` at runtime; migrations use `DIRECT_URL`.
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

globalForPrisma.prisma = prisma;
