/**
 * Validated public frontend environment variables.
 * Never place secrets in NEXT_PUBLIC_* variables.
 */
const DEFAULT_DEV_API_BASE_URL = "http://localhost:5000/api/v1";

function normalizeApiBaseUrl(rawValue: string | undefined): string {
  const candidate = (rawValue ?? DEFAULT_DEV_API_BASE_URL).trim();

  if (!candidate) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL must not be empty.");
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(
      `Invalid NEXT_PUBLIC_API_BASE_URL: expected an absolute http(s) URL.`,
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      "Invalid NEXT_PUBLIC_API_BASE_URL: protocol must be http:// or https://.",
    );
  }

  // Strip trailing slashes so endpoint paths join predictably.
  return candidate.replace(/\/+$/, "");
}

const apiBaseUrl = normalizeApiBaseUrl(
  process.env.NEXT_PUBLIC_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_URL,
);

export const publicEnv = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "ShopSphere",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  apiBaseUrl,
  /** @deprecated Prefer `publicEnv.apiBaseUrl`. Retained for backward compatibility. */
  apiUrl: apiBaseUrl,
} as const;
