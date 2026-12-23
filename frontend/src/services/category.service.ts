import { apiClient } from "@/lib/api-client";
import type { ApiCategoryListResponse, ApiCategoryResponse } from "@/types/api";

export const categoryService = {
  listCategories(signal?: AbortSignal): Promise<ApiCategoryListResponse> {
    return apiClient.get<ApiCategoryListResponse>("/categories", { signal });
  },

  getCategoryBySlug(
    slug: string,
    signal?: AbortSignal,
  ): Promise<ApiCategoryResponse> {
    return apiClient.get<ApiCategoryResponse>(
      `/categories/${encodeURIComponent(slug)}`,
      { signal },
    );
  },
} as const;
