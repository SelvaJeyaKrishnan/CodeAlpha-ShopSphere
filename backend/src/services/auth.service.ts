import { Prisma, UserRole } from "@prisma/client";
import bcrypt from "bcrypt";
import { env } from "../config/env.js";
import { getPasswordResetMailer } from "../lib/auth-mailer.js";
import { getRefreshTokenMaxAgeMs, signAccessToken } from "../lib/jwt.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { prisma } from "../lib/prisma.js";
import {
  generateOpaqueToken,
  generateSessionFamilyId,
  hashOpaqueToken,
} from "../lib/tokens.js";
import { HttpError } from "../middleware/error-handler.js";
import type { LoginInput, RegisterInput } from "../schemas/auth.schemas.js";

/**
 * Precomputed dummy bcrypt hash so unknown-email logins still pay a bcrypt verification cost,
 * reducing basic timing side-channels without leaking account existence.
 */
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("shopsphere-timing-equalizer-value", 10);

export interface SafeUserResponse {
  id: string;
  name: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  createdAt: Date;
}

export interface AuthSessionResult {
  user: SafeUserResponse;
  accessToken: string;
  refreshToken: string;
}

function toSafeUser(user: {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  createdAt: Date;
}): SafeUserResponse {
  return {
    id: user.id,
    name: user.fullName,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

async function createRefreshSessionRecord(
  client: Prisma.TransactionClient | typeof prisma,
  userId: string,
  familyId: string,
): Promise<{ rawRefreshToken: string; tokenHash: string }> {
  const rawRefreshToken = generateOpaqueToken(48);
  const tokenHash = hashOpaqueToken(rawRefreshToken);
  const expiresAt = new Date(Date.now() + getRefreshTokenMaxAgeMs());

  await client.refreshSession.create({
    data: {
      userId,
      familyId,
      tokenHash,
      expiresAt,
    },
  });

  return { rawRefreshToken, tokenHash };
}

export async function registerCustomer(input: RegisterInput): Promise<AuthSessionResult> {
  const email = input.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    throw new HttpError(409, "An account with this email address already exists.");
  }

  const passwordHash = await hashPassword(input.password);

  let createdUser;
  try {
    createdUser = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email,
        phone: input.phone ?? null,
        passwordHash,
        // Always assign customer role on self-registration regardless of client payload.
        role: UserRole.customer,
        isActive: true,
        termsAcceptedAt: input.acceptedTerms ? new Date() : null,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new HttpError(409, "An account with this email address already exists.");
    }
    throw err;
  }

  const accessToken = signAccessToken({
    sub: createdUser.id,
    email: createdUser.email,
    role: createdUser.role,
  });
  const { rawRefreshToken } = await createRefreshSessionRecord(
    prisma,
    createdUser.id,
    generateSessionFamilyId(),
  );

  return {
    user: toSafeUser(createdUser),
    accessToken,
    refreshToken: rawRefreshToken,
  };
}

export async function loginWithPassword(input: LoginInput): Promise<AuthSessionResult> {
  const email = input.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      passwordHash: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user) {
    await verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    throw new HttpError(401, "Invalid email or password.");
  }

  const passwordValid = await verifyPassword(input.password, user.passwordHash);
  if (!passwordValid || !user.isActive) {
    throw new HttpError(401, "Invalid email or password.");
  }

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });
  const { rawRefreshToken } = await createRefreshSessionRecord(
    prisma,
    user.id,
    generateSessionFamilyId(),
  );

  return {
    user: toSafeUser(user),
    accessToken,
    refreshToken: rawRefreshToken,
  };
}

/**
 * Rotates an opaque refresh token inside a transaction.
 * If an already-revoked token is replayed, revokes the entire session family immediately.
 */
export async function rotateRefreshSession(
  rawRefreshToken: string,
): Promise<AuthSessionResult> {
  const tokenHash = hashOpaqueToken(rawRefreshToken);
  const existing = await prisma.refreshSession.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      },
    },
  });

  if (!existing) {
    throw new HttpError(401, "Invalid or expired refresh session.");
  }

  const now = new Date();

  if (existing.revokedAt !== null) {
    // Token reuse detected — revoke every session in this family.
    await prisma.refreshSession.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: now },
    });
    throw new HttpError(401, "Session invalidated. Please sign in again.");
  }

  if (existing.expiresAt <= now || !existing.user.isActive) {
    await prisma.refreshSession.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: now },
    });
    throw new HttpError(401, "Invalid or expired refresh session.");
  }

  const nextRawToken = generateOpaqueToken(48);
  const nextTokenHash = hashOpaqueToken(nextRawToken);
  const nextExpiresAt = new Date(Date.now() + getRefreshTokenMaxAgeMs());

  const rotated = await prisma.$transaction(async (tx) => {
    const claimed = await tx.refreshSession.updateMany({
      where: { id: existing.id, revokedAt: null },
      data: {
        revokedAt: now,
        replacedByTokenHash: nextTokenHash,
      },
    });

    if (claimed.count !== 1) {
      // Concurrent replay detected — revoke the whole family.
      await tx.refreshSession.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: now },
      });
      return false;
    }

    await tx.refreshSession.create({
      data: {
        userId: existing.userId,
        familyId: existing.familyId,
        tokenHash: nextTokenHash,
        expiresAt: nextExpiresAt,
      },
    });

    return true;
  });

  if (!rotated) {
    throw new HttpError(401, "Session invalidated. Please sign in again.");
  }

  const accessToken = signAccessToken({
    sub: existing.user.id,
    email: existing.user.email,
    role: existing.user.role,
  });

  return {
    user: toSafeUser(existing.user),
    accessToken,
    refreshToken: nextRawToken,
  };
}

export async function logoutSession(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;
  const tokenHash = hashOpaqueToken(rawRefreshToken);
  const existing = await prisma.refreshSession.findUnique({
    where: { tokenHash },
    select: { familyId: true },
  });
  if (!existing) return;

  await prisma.refreshSession.updateMany({
    where: { familyId: existing.familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getCurrentUserProfile(userId: string): Promise<SafeUserResponse> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user || !user.isActive) {
    throw new HttpError(401, "Authentication required.");
  }

  return toSafeUser(user);
}

/**
 * Generates a hashed one-time password reset token if an active account exists.
 * Always succeeds silently for unknown emails to prevent account enumeration.
 */
export async function requestPasswordReset(emailInput: string): Promise<void> {
  const email = emailInput.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, isActive: true },
  });

  if (!user || !user.isActive) {
    return;
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashOpaqueToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + env.PASSWORD_RESET_TOKEN_TTL_MINUTES * 60 * 1000,
  );

  const createdToken = await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: now },
    });

    return tx.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
      select: { id: true },
    });
  });

  try {
    await getPasswordResetMailer().sendPasswordReset({
      to: user.email,
      token: rawToken,
      expiresAt,
    });
  } catch (err: unknown) {
    // Ensure a failed delivery never leaves an unintended valid reset token active.
    await prisma.passwordResetToken
      .updateMany({
        where: { id: createdToken.id, usedAt: null },
        data: { usedAt: new Date() },
      })
      .catch(() => {
        // Best-effort cleanup; never expose internals.
      });

    if (env.NODE_ENV !== "test") {
      const label = err instanceof Error ? err.name : "EmailDeliveryError";
      console.error(`[ShopSphere Auth] Password reset email failed (${label}).`);
    }
    // Swallow to preserve generic anti-enumeration response.
  }
}

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string,
): Promise<void> {
  const tokenHash = hashOpaqueToken(rawToken);
  const tokenRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      usedAt: true,
      user: { select: { isActive: true } },
    },
  });

  const now = new Date();
  if (
    !tokenRecord ||
    tokenRecord.usedAt !== null ||
    tokenRecord.expiresAt <= now ||
    !tokenRecord.user.isActive
  ) {
    throw new HttpError(400, "Invalid or expired password reset token.");
  }

  const newPasswordHash = await hashPassword(newPassword);

  const succeeded = await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: {
        id: tokenRecord.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });

    if (claimed.count !== 1) {
      return false;
    }

    await tx.user.update({
      where: { id: tokenRecord.userId },
      data: { passwordHash: newPasswordHash },
    });

    // Invalidate all remaining unused reset tokens for this user.
    await tx.passwordResetToken.updateMany({
      where: { userId: tokenRecord.userId, usedAt: null },
      data: { usedAt: now },
    });

    // Revoke all active refresh sessions so existing sessions must re-authenticate.
    await tx.refreshSession.updateMany({
      where: { userId: tokenRecord.userId, revokedAt: null },
      data: { revokedAt: now },
    });

    return true;
  });

  if (!succeeded) {
    throw new HttpError(400, "Invalid or expired password reset token.");
  }
}
