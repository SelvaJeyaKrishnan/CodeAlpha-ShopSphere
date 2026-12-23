import type { ApiHealthResponse } from "@/types/api";
import { publicEnv } from "./env";

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "ABORTED"
  | "UNKNOWN";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly fieldErrors?: Record<string, string[]>;
  public readonly details?: unknown;

  constructor(
    message: string,
    status: number,
    options: {
      code?: ApiErrorCode;
      fieldErrors?: Record<string, string[]>;
      details?: unknown;
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = options.code ?? statusToErrorCode(status);
    this.fieldErrors = options.fieldErrors;
    this.details = options.details;
  }
}

export function statusToErrorCode(status: number): ApiErrorCode {
  if (status === 400) return "BAD_REQUEST";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 429) return "RATE_LIMITED";
  if (status >= 500) return "SERVER_ERROR";
  return "UNKNOWN";
}

function getDefaultErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return "Please check the submitted information and try again.";
    case 401:
      return "Please sign in to continue.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested resource could not be found.";
    case 409:
      return "This request conflicts with existing data.";
    case 429:
      return "Too many requests. Please wait a moment and try again.";
    default:
      return status >= 500
        ? "Something went wrong on the server. Please try again shortly."
        : `Request failed with status ${status}.`;
  }
}

function extractFieldErrors(payload: unknown): Record<string, string[]> | undefined {
  if (typeof payload !== "object" || payload === null || !("details" in payload)) {
    return undefined;
  }
  const details = (payload as { details?: unknown }).details;
  if (typeof details !== "object" || details === null || Array.isArray(details)) {
    return undefined;
  }
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(details)) {
    if (Array.isArray(value) && value.every((entry) => typeof entry === "string")) {
      fieldErrors[key] = value;
    }
  }
  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

export type QueryParamValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, QueryParamValue>;
  timeoutMs?: number;
  /**
   * Opt-in single-flight cookie refresh retry on HTTP 401.
   * Disabled by default for Phase 3.7.1 foundation safety; skipped for `/auth/*` routes.
   */
  retryOnUnauthorized?: boolean;
}

const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Single-flight refresh coordinator preventing concurrent `/auth/refresh` storms.
 * Never reads HTTP-only cookies or stores tokens in localStorage.
 */
let activeRefreshPromise: Promise<boolean> | null = null;

export async function refreshAuthSession(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const response = await fetch(`${publicEnv.apiBaseUrl}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

function buildUrl(path: string, query?: Record<string, QueryParamValue>): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${publicEnv.apiBaseUrl}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function createTimeoutController(
  timeoutMs: number,
  externalSignal?: AbortSignal | null,
): { signal: AbortSignal; cleanup: () => void; didTimeout: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return undefined;
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return (await response.json()) as unknown;
    } catch {
      return undefined;
    }
  }
  const text = await response.text();
  return text.length > 0 ? text : undefined;
}

async function executeFetch<T>(
  path: string,
  options: ApiRequestOptions,
  hasRetried: boolean,
): Promise<T> {
  const {
    body,
    query,
    headers,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retryOnUnauthorized = false,
    signal: externalSignal,
    ...rest
  } = options;

  const { signal, cleanup, didTimeout } = createTimeoutController(
    timeoutMs,
    externalSignal,
  );

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }
  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...rest,
      signal,
      credentials: "include",
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    cleanup();
    if (didTimeout()) {
      throw new ApiError("The request timed out. Please try again.", 0, {
        code: "TIMEOUT",
      });
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("The request was cancelled.", 0, {
        code: "ABORTED",
      });
    }
    throw new ApiError(
      "Unable to reach the ShopSphere API. Please check your connection and try again.",
      0,
      { code: "NETWORK_ERROR" },
    );
  }

  cleanup();

  const isAuthEndpoint = path.startsWith("/auth/") || path.startsWith("auth/");
  if (
    response.status === 401 &&
    retryOnUnauthorized &&
    !hasRetried &&
    !isAuthEndpoint
  ) {
    const refreshed = await refreshAuthSession();
    if (refreshed) {
      return executeFetch<T>(path, options, true);
    }
  }

  const payload = await parseResponseBody(response);

  if (!response.ok) {
    const serverMessage =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof (payload as { error?: unknown }).error === "string"
        ? (payload as { error: string }).error
        : undefined;

    throw new ApiError(
      serverMessage || getDefaultErrorMessage(response.status),
      response.status,
      {
        code: statusToErrorCode(response.status),
        fieldErrors: extractFieldErrors(payload),
        details: response.status >= 500 ? undefined : payload,
      },
    );
  }

  return payload as T;
}

/**
 * Shared HTTP client targeting the ShopSphere Express backend.
 * Always includes HTTP-only auth cookies via `credentials: "include"`.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  return executeFetch<T>(path, options, false);
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<ApiRequestOptions, "method" | "body">) =>
    apiFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, "method" | "body">) =>
    apiFetch<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, "method" | "body">) =>
    apiFetch<T>(path, { ...options, method: "PATCH", body }),
  put: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, "method" | "body">) =>
    apiFetch<T>(path, { ...options, method: "PUT", body }),
  delete: <T>(path: string, options?: Omit<ApiRequestOptions, "method">) =>
    apiFetch<T>(path, { ...options, method: "DELETE" }),
} as const;

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/**
 * Safe connectivity helper targeting `GET /api/v1/health`.
 * Never throws secrets or stack traces.
 */
export async function checkBackendHealth(
  options?: Pick<ApiRequestOptions, "signal" | "timeoutMs">,
): Promise<ApiHealthResponse> {
  return apiClient.get<ApiHealthResponse>("/health", {
    ...options,
    timeoutMs: options?.timeoutMs ?? 5_000,
    retryOnUnauthorized: false,
  });
}
