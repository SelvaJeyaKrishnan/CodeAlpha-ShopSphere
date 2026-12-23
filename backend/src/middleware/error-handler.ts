import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../config/env.js";

export class HttpError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: "Route not found." });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    const payload: Record<string, unknown> = { error: err.message };
    if (err.details !== undefined) {
      payload.details = err.details;
    }
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed.",
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: unknown }).status === 400
  ) {
    res.status(400).json({ error: "Invalid JSON request body." });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({ error: "A record with this value already exists." });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({ error: "Requested record was not found." });
      return;
    }
    if (err.code === "P2003") {
      res.status(400).json({ error: "Invalid reference to a related record." });
      return;
    }
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    if (env.NODE_ENV !== "test") {
      console.error("[ShopSphere API Error] PrismaClientInitializationError");
    }
    res.status(503).json({
      error: "Service temporarily unavailable. Please try again shortly.",
    });
    return;
  }

  if (
    err instanceof Prisma.PrismaClientUnknownRequestError ||
    err instanceof Prisma.PrismaClientRustPanicError ||
    err instanceof Prisma.PrismaClientValidationError
  ) {
    if (env.NODE_ENV !== "test") {
      console.error("[ShopSphere API Error]", err.name);
    }
    res.status(500).json({ error: "Internal server error." });
    return;
  }

  const message =
    env.NODE_ENV === "production"
      ? "Internal server error."
      : err instanceof Error
        ? err.message
        : "Unexpected server error.";

  if (env.NODE_ENV !== "test") {
    console.error("[ShopSphere API Error]", err instanceof Error ? err.name : "UnknownError");
  }

  res.status(500).json({ error: message });
}
