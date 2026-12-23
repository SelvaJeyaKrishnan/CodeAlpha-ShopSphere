import { apiClient, refreshAuthSession } from "@/lib/api-client";
import type {
  ApiAuthResponse,
  ApiForgotPasswordRequest,
  ApiForgotPasswordResponse,
  ApiLoginRequest,
  ApiMessageResponse,
  ApiRegisterRequest,
  ApiResetPasswordRequest,
} from "@/types/api";

/**
 * Centralized frontend authentication service targeting `/api/v1/auth/*`.
 * Uses HTTP-only cookies exclusively via `apiClient` (`credentials: "include"`).
 * Never stores access or refresh tokens in localStorage or sessionStorage.
 */
export const authService = {
  register(payload: ApiRegisterRequest): Promise<ApiAuthResponse> {
    return apiClient.post<ApiAuthResponse>("/auth/register", payload, {
      retryOnUnauthorized: false,
    });
  },

  login(payload: ApiLoginRequest): Promise<ApiAuthResponse> {
    return apiClient.post<ApiAuthResponse>("/auth/login", payload, {
      retryOnUnauthorized: false,
    });
  },

  logout(): Promise<ApiMessageResponse> {
    return apiClient.post<ApiMessageResponse>("/auth/logout", undefined, {
      retryOnUnauthorized: false,
    });
  },

  getCurrentUser(signal?: AbortSignal): Promise<ApiAuthResponse> {
    return apiClient.get<ApiAuthResponse>("/auth/me", {
      signal,
      retryOnUnauthorized: true,
    });
  },

  refreshSession(): Promise<boolean> {
    return refreshAuthSession();
  },

  forgotPassword(
    payload: ApiForgotPasswordRequest,
  ): Promise<ApiForgotPasswordResponse> {
    return apiClient.post<ApiForgotPasswordResponse>(
      "/auth/forgot-password",
      payload,
      { retryOnUnauthorized: false },
    );
  },

  resetPassword(payload: ApiResetPasswordRequest): Promise<ApiMessageResponse> {
    return apiClient.post<ApiMessageResponse>("/auth/reset-password", payload, {
      retryOnUnauthorized: false,
    });
  },
} as const;
