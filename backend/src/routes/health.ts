import { Router } from "express";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";

export const healthRouter = Router();

async function checkDatabaseConnection(): Promise<boolean> {
  if (!env.DATABASE_URL) return false;
  let timer: NodeJS.Timeout | undefined;
  const ping = prisma.$queryRaw`SELECT 1`;
  // Prevent unhandled rejection if the timeout wins Promise.race before ping settles.
  ping.catch(() => {});
  try {
    await Promise.race([
      ping,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Database ping timeout")), 10_000);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

healthRouter.get("/", async (_req, res) => {
  const databaseConfigured = Boolean(env.DATABASE_URL);
  const databaseConnected = await checkDatabaseConnection();
  const isHealthy = !databaseConfigured || databaseConnected;

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "ok" : "degraded",
    service: "shopsphere-backend",
    environment: env.NODE_ENV,
    databaseConfigured,
    databaseConnected,
    timestamp: new Date().toISOString(),
  });
});
