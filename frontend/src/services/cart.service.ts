import { apiClient } from "@/lib/api-client";
import type {
  ApiAddCartItemRequest,
  ApiCartResponse,
  ApiUpdateCartItemRequest,
} from "@/types/api";

/**
 * Authenticated customer cart service backed by Express + Neon PostgreSQL.
 * Never sends userId, unitPrice, totals, or stock counts from the client.
 */
export const cartService = {
  getCart(signal?: AbortSignal): Promise<ApiCartResponse> {
    return apiClient.get<ApiCartResponse>("/cart", {
      signal,
      retryOnUnauthorized: true,
    });
  },

  addCartItem(payload: ApiAddCartItemRequest): Promise<ApiCartResponse> {
    return apiClient.post<ApiCartResponse>("/cart/items", payload, {
      retryOnUnauthorized: true,
    });
  },

  updateCartItem(
    itemId: string,
    payload: ApiUpdateCartItemRequest,
  ): Promise<ApiCartResponse> {
    return apiClient.patch<ApiCartResponse>(
      `/cart/items/${encodeURIComponent(itemId)}`,
      payload,
      { retryOnUnauthorized: true },
    );
  },

  removeCartItem(itemId: string): Promise<ApiCartResponse> {
    return apiClient.delete<ApiCartResponse>(
      `/cart/items/${encodeURIComponent(itemId)}`,
      { retryOnUnauthorized: true },
    );
  },

  clearCart(): Promise<ApiCartResponse> {
    return apiClient.delete<ApiCartResponse>("/cart", {
      retryOnUnauthorized: true,
    });
  },
} as const;
