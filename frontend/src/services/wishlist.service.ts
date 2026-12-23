import { apiClient } from "@/lib/api-client";
import type {
  ApiAddWishlistItemRequest,
  ApiWishlistResponse,
} from "@/types/api";

/**
 * Authenticated customer wishlist service backed by Express + Neon PostgreSQL.
 * Never sends userId from the client; backend derives ownership from HTTP-only auth cookies.
 */
export const wishlistService = {
  getWishlist(signal?: AbortSignal): Promise<ApiWishlistResponse> {
    return apiClient.get<ApiWishlistResponse>("/wishlist", {
      signal,
      retryOnUnauthorized: true,
    });
  },

  addWishlistItem(payload: ApiAddWishlistItemRequest): Promise<ApiWishlistResponse> {
    return apiClient.post<ApiWishlistResponse>("/wishlist/items", payload, {
      retryOnUnauthorized: true,
    });
  },

  removeWishlistItem(productId: string): Promise<ApiWishlistResponse> {
    return apiClient.delete<ApiWishlistResponse>(
      `/wishlist/items/${encodeURIComponent(productId)}`,
      { retryOnUnauthorized: true },
    );
  },

  clearWishlist(): Promise<ApiWishlistResponse> {
    return apiClient.delete<ApiWishlistResponse>("/wishlist", {
      retryOnUnauthorized: true,
    });
  },
} as const;
