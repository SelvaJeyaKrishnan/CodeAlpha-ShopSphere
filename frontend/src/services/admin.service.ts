import { apiClient } from "@/lib/api-client";
import type {
  ApiAdminCategoryResponse,
  ApiAdminOrderListResponse,
  ApiAdminOrderResponse,
  ApiAdminProductListQuery,
  ApiAdminProductListResponse,
  ApiAdminProductResponse,
  ApiAdminUpdateOrderStatusRequest,
  ApiAuthResponse,
  ApiMessageResponse,
  ApiOrderStatus,
  ApiPagination,
  ApiPaymentStatus,
  ApiProductSpec,
} from "@/types/api";

export interface ApiAdminCustomerSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpentCents: number;
}

export interface ApiAdminCustomerDetail extends ApiAdminCustomerSummary {
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: ApiOrderStatus;
    paymentStatus: ApiPaymentStatus;
    totalCents: number;
    currency: string;
    createdAt: string;
  }>;
}

export interface ApiAdminCustomerListResponse {
  items: ApiAdminCustomerSummary[];
  pagination: ApiPagination;
}

export interface ApiAdminCustomerResponse {
  customer: ApiAdminCustomerDetail;
}

export interface ApiAdminCustomerListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: "all" | "active" | "inactive";
}

export interface ApiAdminAnalytics {
  periodDays: number;
  revenueDefinition: string;
  totals: {
    totalCustomers: number;
    totalOrders: number;
    eligibleOrdersCount: number;
    revenueCents: number;
    averageOrderValueCents: number;
  };
  orderStatusBreakdown: Record<ApiOrderStatus, number>;
  salesTrend: Array<{
    date: string;
    orders: number;
    revenueCents: number;
  }>;
  bestSellingProducts: Array<{
    productId: string;
    productName: string;
    sku: string | null;
    unitsSold: number;
    revenueCents: number;
  }>;
}

export interface ApiAdminAnalyticsResponse {
  analytics: ApiAdminAnalytics;
}

export interface ApiStoreSettings {
  id: string;
  storeName: string;
  supportEmail: string;
  currency: string;
  defaultShippingCents: number;
  freeShippingThresholdCents: number;
  codEnabled: boolean;
  updatedAt: string;
}

export interface ApiStoreSettingsResponse {
  settings: ApiStoreSettings;
}

export interface ApiUpdateStoreSettingsRequest {
  storeName?: string;
  supportEmail?: string;
  currency?: string;
  defaultShippingCents?: number;
  freeShippingThresholdCents?: number;
  codEnabled?: boolean;
}

export interface ApiUpdateAdminProfileRequest {
  fullName?: string;
  phone?: string | null;
}

export interface ApiCreateCategoryRequest {
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export type ApiUpdateCategoryRequest = Partial<ApiCreateCategoryRequest>;

export interface ApiCreateProductRequest {
  sku: string;
  name: string;
  slug: string;
  brand?: string | null;
  description: string;
  priceCents: number;
  compareAtPriceCents?: number | null;
  stockQuantity?: number;
  reorderThreshold?: number;
  specs?: ApiProductSpec[] | null;
  isActive?: boolean;
  isFeatured?: boolean;
  isTrending?: boolean;
  isBestSeller?: boolean;
  isNew?: boolean;
  imageUrls: string[];
  categoryId: string;
}

export type ApiUpdateProductRequest = Partial<ApiCreateProductRequest>;

export interface ApiAdminOrderListQuery {
  page?: number;
  pageSize?: number;
  status?: ApiOrderStatus;
}

/**
 * Authenticated Admin API service backed by Express + Neon PostgreSQL.
 * Every route enforces `authenticate` + `requireAdmin` (`store_admin` | `ops_manager`) on the backend.
 */
export const adminService = {
  // --- Categories ---
  createCategory(
    payload: ApiCreateCategoryRequest,
  ): Promise<ApiAdminCategoryResponse> {
    return apiClient.post<ApiAdminCategoryResponse>("/admin/categories", payload, {
      retryOnUnauthorized: true,
    });
  },

  updateCategory(
    id: string,
    payload: ApiUpdateCategoryRequest,
  ): Promise<ApiAdminCategoryResponse> {
    return apiClient.patch<ApiAdminCategoryResponse>(
      `/admin/categories/${encodeURIComponent(id)}`,
      payload,
      { retryOnUnauthorized: true },
    );
  },

  deleteCategory(id: string): Promise<ApiMessageResponse> {
    return apiClient.delete<ApiMessageResponse>(
      `/admin/categories/${encodeURIComponent(id)}`,
      { retryOnUnauthorized: true },
    );
  },

  // --- Products ---
  listProducts(
    query: ApiAdminProductListQuery = {},
    signal?: AbortSignal,
  ): Promise<ApiAdminProductListResponse> {
    return apiClient.get<ApiAdminProductListResponse>("/admin/products", {
      query: {
        page: query.page,
        pageSize: query.pageSize,
        search: query.search,
        categoryId: query.categoryId,
        isActive: query.isActive,
        stockStatus: query.stockStatus,
        sort: query.sort,
      },
      signal,
      retryOnUnauthorized: true,
    });
  },

  getProductById(
    id: string,
    signal?: AbortSignal,
  ): Promise<ApiAdminProductResponse> {
    return apiClient.get<ApiAdminProductResponse>(
      `/admin/products/${encodeURIComponent(id)}`,
      { signal, retryOnUnauthorized: true },
    );
  },

  createProduct(
    payload: ApiCreateProductRequest,
  ): Promise<ApiAdminProductResponse> {
    return apiClient.post<ApiAdminProductResponse>("/admin/products", payload, {
      retryOnUnauthorized: true,
    });
  },

  updateProduct(
    id: string,
    payload: ApiUpdateProductRequest,
  ): Promise<ApiAdminProductResponse> {
    return apiClient.patch<ApiAdminProductResponse>(
      `/admin/products/${encodeURIComponent(id)}`,
      payload,
      { retryOnUnauthorized: true },
    );
  },

  deleteProduct(id: string): Promise<ApiMessageResponse> {
    return apiClient.delete<ApiMessageResponse>(
      `/admin/products/${encodeURIComponent(id)}`,
      { retryOnUnauthorized: true },
    );
  },

  // --- Orders ---
  listOrders(
    query: ApiAdminOrderListQuery = {},
    signal?: AbortSignal,
  ): Promise<ApiAdminOrderListResponse> {
    return apiClient.get<ApiAdminOrderListResponse>("/admin/orders", {
      query: {
        page: query.page,
        pageSize: query.pageSize,
        status: query.status,
      },
      signal,
      retryOnUnauthorized: true,
    });
  },

  getOrderById(
    id: string,
    signal?: AbortSignal,
  ): Promise<ApiAdminOrderResponse> {
    return apiClient.get<ApiAdminOrderResponse>(
      `/admin/orders/${encodeURIComponent(id)}`,
      { signal, retryOnUnauthorized: true },
    );
  },

  updateOrderStatus(
    id: string,
    payload: ApiAdminUpdateOrderStatusRequest,
  ): Promise<ApiAdminOrderResponse> {
    return apiClient.patch<ApiAdminOrderResponse>(
      `/admin/orders/${encodeURIComponent(id)}/status`,
      payload,
      { retryOnUnauthorized: true },
    );
  },

  // --- Customers ---
  listCustomers(
    query: ApiAdminCustomerListQuery = {},
    signal?: AbortSignal,
  ): Promise<ApiAdminCustomerListResponse> {
    return apiClient.get<ApiAdminCustomerListResponse>("/admin/customers", {
      query: {
        page: query.page,
        pageSize: query.pageSize,
        search: query.search,
        status: query.status,
      },
      signal,
      retryOnUnauthorized: true,
    });
  },

  getCustomerById(
    id: string,
    signal?: AbortSignal,
  ): Promise<ApiAdminCustomerResponse> {
    return apiClient.get<ApiAdminCustomerResponse>(
      `/admin/customers/${encodeURIComponent(id)}`,
      { signal, retryOnUnauthorized: true },
    );
  },

  // --- Analytics ---
  getAnalytics(
    days: 7 | 30 | 90 = 30,
    signal?: AbortSignal,
  ): Promise<ApiAdminAnalyticsResponse> {
    return apiClient.get<ApiAdminAnalyticsResponse>("/admin/analytics", {
      query: { days },
      signal,
      retryOnUnauthorized: true,
    });
  },

  // --- Store Settings ---
  getSettings(signal?: AbortSignal): Promise<ApiStoreSettingsResponse> {
    return apiClient.get<ApiStoreSettingsResponse>("/admin/settings", {
      signal,
      retryOnUnauthorized: true,
    });
  },

  updateSettings(
    payload: ApiUpdateStoreSettingsRequest,
  ): Promise<ApiStoreSettingsResponse> {
    return apiClient.patch<ApiStoreSettingsResponse>("/admin/settings", payload, {
      retryOnUnauthorized: true,
    });
  },

  // --- Admin Profile ---
  updateProfile(
    payload: ApiUpdateAdminProfileRequest,
  ): Promise<ApiAuthResponse> {
    return apiClient.patch<ApiAuthResponse>("/admin/profile", payload, {
      retryOnUnauthorized: true,
    });
  },
} as const;
