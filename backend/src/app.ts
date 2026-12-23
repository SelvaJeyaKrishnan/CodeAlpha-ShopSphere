import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type RequestHandler } from "express";
import * as helmetModule from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { apiRouter } from "./routes/index.js";

/**
 * Helmet 9 ships dual ESM/CJS exports whose declaration file resolves differently
 * under local `NodeNext` builds vs Vercel's `@vercel/node` TypeScript compiler.
 */
type HelmetFactory = () => RequestHandler;
const helmet: HelmetFactory =
  typeof helmetModule === "function"
    ? (helmetModule as unknown as HelmetFactory)
    : (helmetModule.default as unknown as HelmetFactory);

export function createApp() {
  const app = express();

  if (env.TRUST_PROXY) {
    app.set("trust proxy", 1);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.use("/api/v1", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

/**
 * Shared Express 5 application instance for both local HTTP startup (`server.ts`)
 * and Vercel Serverless Functions (`api/index.ts`).
 */
export const app = createApp();
export default app;
