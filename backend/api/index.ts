import { app } from "../src/app.js";

/**
 * Vercel Serverless Function entrypoint for the ShopSphere Express 5 API.
 * Imports the shared app instance without invoking `app.listen()`.
 * Preserves all `/api/v1/*` routes, middleware, CORS, cookies, and error handlers.
 */
export default app;
