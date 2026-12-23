import { UserRole } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { prisma } from "../lib/prisma.js";

export const ADMIN_ROLES: readonly UserRole[] = [
  UserRole.store_admin,
  UserRole.ops_manager,
];

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

async function resolveAuthenticatedUser(token: string): Promise<AuthenticatedUser | null> {
  const payload = verifyAccessToken(token);
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };
}

/**
 * Verifies the HTTP-only access JWT cookie and confirms the account still exists and is active.
 * Always derives the active role from the database rather than trusting stale or client-supplied roles.
 */
export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[env.JWT_COOKIE_NAME] as string | undefined;

  if (!token) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  try {
    const user = await resolveAuthenticatedUser(token);
    if (!user) {
      res.status(401).json({ error: "Invalid or expired session token." });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session token." });
  }
}

/**
 * Attaches `req.user` when a valid active session cookie is present; otherwise continues unauthenticated.
 */
export async function optionalAuthenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[env.JWT_COOKIE_NAME] as string | undefined;
  if (!token) {
    next();
    return;
  }

  try {
    const user = await resolveAuthenticatedUser(token);
    if (user) {
      req.user = user;
    }
  } catch {
    // Treat invalid/expired optional cookie as unauthenticated.
  }

  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: "Access denied. Insufficient role permissions." });
      return;
    }

    next();
  };
}

export const requireAdmin = requireRole(...ADMIN_ROLES);
