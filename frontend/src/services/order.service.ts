import { apiClient } from "@/lib/api-client";
import type {
  ApiCheckoutValidateRequest,
  ApiCheckoutValidateResponse,
  ApiCreateOrderRequest,
  ApiOrderListQuery,
  ApiOrderListResponse,
  ApiOrderResponse,
} from "@/types/api";

/**
 * Authenticated customer checkout & order service backed by Express + Neon PostgreSQL.
 * Never sends client-calculated prices, totals, taxes, discounts, or user IDs.
 */
export const orderService = {
  validateCheckout(
    payload: ApiCheckoutValidateRequest,
    signal?: AbortSignal,
  ): Promise<ApiCheckoutValidateResponse> {
    return apiClient.post<ApiCheckoutValidateResponse>(
      "/checkout/validate",
      payload,
      { signal, retryOnUnauthorized: true },
    );
  },

  createOrder(
    payload: ApiCreateOrderRequest,
    idempotencyKey?: string,
  ): Promise<ApiOrderResponse> {
    const key = idempotencyKey ?? payload.idempotencyKey;
    return apiClient.post<ApiOrderResponse>(
      "/orders",
      { ...payload, ...(key ? { idempotencyKey: key } : {}) },
      {
        retryOnUnauthorized: true,
        headers: key ? { "Idempotency-Key": key } : undefined,
      },
    );
  },

  listOrders(
    query: ApiOrderListQuery = {},
    signal?: AbortSignal,
  ): Promise<ApiOrderListResponse> {
    return apiClient.get<ApiOrderListResponse>("/orders", {
      query: {
        page: query.page,
        pageSize: query.pageSize,
        status: query.status,
      },
      signal,
      retryOnUnauthorized: true,
    });
  },

  getOrderById(id: string, signal?: AbortSignal): Promise<ApiOrderResponse> {
    return apiClient.get<ApiOrderResponse>(
      `/orders/${encodeURIComponent(id)}`,
      { signal, retryOnUnauthorized: true },
    );
  },

  cancelOrder(id: string): Promise<ApiOrderResponse> {
    return apiClient.post<ApiOrderResponse>(
      `/orders/${encodeURIComponent(id)}/cancel`,
      undefined,
      { retryOnUnauthorized: true },
    );
  },
} as const;
