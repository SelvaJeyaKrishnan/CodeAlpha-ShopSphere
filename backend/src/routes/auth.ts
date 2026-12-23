import { UserRole } from "@prisma/client";
import { Router } from "express";
import { env, isEmailDeliveryConfigured } from "../config/env.js";
import {
  clearAllAuthCookies,
  setAuthCookie,
  setRefreshCookie,
} from "../lib/jwt.js";
import {
  ADMIN_ROLES,
  authenticate,
  requireAdmin,
  requireRole,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import { createRateLimiter } from "../middleware/rate-limit.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../schemas/auth.schemas.js";
import {
  getCurrentUserProfile,
  loginWithPassword,
  logoutSession,
  registerCustomer,
  requestPasswordReset,
  resetPasswordWithToken,
  rotateRefreshSession,
} from "../services/auth.service.js";

export const authRouter = Router();

const authRateLimit = createRateLimiter({
  keyPrefix: "auth:register",
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many registration attempts. Please try again later.",
});

const loginRateLimit = createRateLimiter({
  keyPrefix: "auth:login",
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many sign-in attempts. Please try again later.",
});

const refreshRateLimit = createRateLimiter({
  keyPrefix: "auth:refresh",
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many session refresh requests. Please try again later.",
});

const forgotPasswordRateLimit = createRateLimiter({
  keyPrefix: "auth:forgot-password",
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many password recovery attempts. Please try again later.",
});

const resetPasswordRateLimit = createRateLimiter({
  keyPrefix: "auth:reset-password",
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many password reset attempts. Please try again later.",
});

authRouter.post("/register", authRateLimit, async (req, res) => {
  const input = registerSchema.parse(req.body);
  const result = await registerCustomer(input);

  setAuthCookie(res, result.accessToken);
  setRefreshCookie(res, result.refreshToken);
  res.status(201).json({ user: result.user });
});

authRouter.post("/login", loginRateLimit, async (req, res) => {
  const input = loginSchema.parse(req.body);
  const result = await loginWithPassword(input);

  setAuthCookie(res, result.accessToken);
  setRefreshCookie(res, result.refreshToken);
  res.status(200).json({ user: result.user });
});

authRouter.post("/logout", async (req, res) => {
  const refreshToken = req.cookies?.[env.JWT_REFRESH_COOKIE_NAME] as string | undefined;
  await logoutSession(refreshToken);

  clearAllAuthCookies(res);
  res.status(200).json({ message: "Signed out successfully." });
});

authRouter.post("/refresh", refreshRateLimit, async (req, res) => {
  const refreshToken = req.cookies?.[env.JWT_REFRESH_COOKIE_NAME] as string | undefined;
  if (!refreshToken) {
    clearAllAuthCookies(res);
    res.status(401).json({ error: "Refresh session required." });
    return;
  }

  try {
    const result = await rotateRefreshSession(refreshToken);
    setAuthCookie(res, result.accessToken);
    setRefreshCookie(res, result.refreshToken);
    res.status(200).json({ user: result.user });
  } catch (err) {
    clearAllAuthCookies(res);
    throw err;
  }
});

authRouter.get("/me", authenticate, async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const user = await getCurrentUserProfile(userId);
  res.status(200).json({ user });
});

authRouter.post("/forgot-password", forgotPasswordRateLimit, async (req, res) => {
  const input = forgotPasswordSchema.parse(req.body);
  await requestPasswordReset(input.email);

  res.status(200).json({
    message:
      "If an account exists for that email, password reset instructions have been prepared.",
    emailDeliveryConfigured: isEmailDeliveryConfigured(),
  });
});

authRouter.post("/reset-password", resetPasswordRateLimit, async (req, res) => {
  const input = resetPasswordSchema.parse(req.body);
  await resetPasswordWithToken(input.token, input.password);

  clearAllAuthCookies(res);
  res.status(200).json({
    message: "Password has been reset successfully. Please sign in with your new password.",
  });
});

/**
 * Lightweight RBAC verification routes (no admin management API implemented yet).
 */
authRouter.get(
  "/protected/customer",
  authenticate,
  requireRole(UserRole.customer, ...ADMIN_ROLES),
  (req: AuthenticatedRequest, res) => {
    res.status(200).json({
      access: "customer",
      userId: req.user?.id,
      role: req.user?.role,
    });
  },
);

authRouter.get(
  "/protected/admin",
  authenticate,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    res.status(200).json({
      access: "admin",
      userId: req.user?.id,
      role: req.user?.role,
    });
  },
);
