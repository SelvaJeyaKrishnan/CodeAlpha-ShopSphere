import type { ApiOrderStatus } from "@/types/api";

/**
 * Mirrors backend `ALLOWED_STATUS_TRANSITIONS` in `backend/src/services/order.service.ts`.
 * Backend remains authoritative and rejects any invalid transition with HTTP 409.
 */
export const ALLOWED_ADMIN_ORDER_TRANSITIONS: Record<
  ApiOrderStatus,
  readonly ApiOrderStatus[]
> = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
