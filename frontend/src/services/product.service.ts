import { apiClient, type QueryParamValue } from "@/lib/api-client";
import type {
  ApiProductListQuery,
  ApiProductListResponse,
  ApiProductResponse,
  ApiProduct,
} from "@/types/api";

export const productService = {
  listProducts(
    query?: ApiProductListQuery,
    signal?: AbortSignal,
  ): Promise<ApiProductListResponse> {
    return apiClient.get<ApiProductListResponse>("/products", {
      query: query as Record<string, QueryParamValue> | undefined,
      signal,
    });
  },

  getFeaturedProducts(
    limit = 8,
    signal?: AbortSignal,
  ): Promise<{ items: ApiProduct[] }> {
    return apiClient.get<{ items: ApiProduct[] }>("/products/featured", {
      query: { limit },
      signal,
    });
  },

  getProductBySlug(
    slug: string,
    signal?: AbortSignal,
  ): Promise<ApiProductResponse> {
    return apiClient.get<ApiProductResponse>(
      `/products/${encodeURIComponent(slug)}`,
      { signal },
    );
  },

  /**
   * Matches actual backend route: `GET /api/v1/products/related/:slug`.
   */
  getRelatedProducts(
    slug: string,
    limit = 4,
    signal?: AbortSignal,
  ): Promise<{ items: ApiProduct[] }> {
    return apiClient.get<{ items: ApiProduct[] }>(
      `/products/related/${encodeURIComponent(slug)}`,
      {
        query: { limit },
        signal,
      },
    );
  },
} as const;
