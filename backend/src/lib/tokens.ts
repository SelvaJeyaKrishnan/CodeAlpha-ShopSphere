import { createHash, randomBytes, randomUUID } from "node:crypto";

/**
 * Generates a cryptographically secure URL-safe opaque token (default: 48 random bytes).
 * Never store raw opaque tokens in the database; persist only `hashOpaqueToken(token)`.
 */
export function generateOpaqueToken(bytes = 48): string {
  return randomBytes(bytes).toString("base64url");
}

/**
 * Returns the SHA-256 hex digest of an opaque token for safe DB storage and lookup.
 */
export function hashOpaqueToken(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}

/**
 * Generates a unique session family identifier for refresh-token rotation & reuse detection.
 */
export function generateSessionFamilyId(): string {
  return randomUUID();
}
