import { apiClient } from "@/lib/api-client";
import type {
  ApiAddressListResponse,
  ApiAddressResponse,
  ApiCreateAddressRequest,
  ApiMessageResponse,
  ApiUpdateAddressRequest,
} from "@/types/api";

/**
 * Authenticated customer address service backed by Express + Neon PostgreSQL.
 * Ownership is always derived from HTTP-only auth cookies on the server.
 */
export const addressService = {
  listAddresses(signal?: AbortSignal): Promise<ApiAddressListResponse> {
    return apiClient.get<ApiAddressListResponse>("/addresses", {
      signal,
      retryOnUnauthorized: true,
    });
  },

  getAddressById(id: string, signal?: AbortSignal): Promise<ApiAddressResponse> {
    return apiClient.get<ApiAddressResponse>(
      `/addresses/${encodeURIComponent(id)}`,
      { signal, retryOnUnauthorized: true },
    );
  },

  createAddress(payload: ApiCreateAddressRequest): Promise<ApiAddressResponse> {
    return apiClient.post<ApiAddressResponse>("/addresses", payload, {
      retryOnUnauthorized: true,
    });
  },

  updateAddress(
    id: string,
    payload: ApiUpdateAddressRequest,
  ): Promise<ApiAddressResponse> {
    return apiClient.patch<ApiAddressResponse>(
      `/addresses/${encodeURIComponent(id)}`,
      payload,
      { retryOnUnauthorized: true },
    );
  },

  setDefaultAddress(id: string): Promise<ApiAddressResponse> {
    return apiClient.patch<ApiAddressResponse>(
      `/addresses/${encodeURIComponent(id)}/default`,
      undefined,
      { retryOnUnauthorized: true },
    );
  },

  deleteAddress(id: string): Promise<ApiMessageResponse> {
    return apiClient.delete<ApiMessageResponse>(
      `/addresses/${encodeURIComponent(id)}`,
      { retryOnUnauthorized: true },
    );
  },
} as const;
