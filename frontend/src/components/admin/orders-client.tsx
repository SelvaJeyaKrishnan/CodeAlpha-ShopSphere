"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
} from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  ORDER_STATUS_BADGES,
  formatCents,
  formatIsoDate,
} from "@/lib/order-ui";
import { adminService } from "@/services/admin.service";
import type { ApiAdminOrder, ApiOrderStatus, ApiPagination } from "@/types/api";

const PAGE_SIZE = 10;

export function OrdersClient() {
  const [orders, setOrders] = useState<ApiAdminOrder[]>([]);
  const [pagination, setPagination] = useState<ApiPagination | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | ApiOrderStatus>("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminService
      .listOrders(
        {
          page,
          pageSize: PAGE_SIZE,
          status: statusFilter === "all" ? undefined : statusFilter,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        setOrders(res.items);
        setPagination(res.pagination);
        setError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setError(getApiErrorMessage(err, "Unable to load orders."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [page, statusFilter, reloadKey]);

  function handleStatusChange(next: "all" | ApiOrderStatus) {
    setStatusFilter(next);
    setPage(1);
    setLoading(true);
    setError(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-headline-md font-semibold text-deep-charcoal">
            Customer Orders
          </h2>
          <p className="text-body-sm text-light-on-surface-variant tabular-nums">
            Live order fulfillment records from Neon PostgreSQL
            {pagination ? ` (${pagination.totalItems} total)` : ""}.
          </p>
        </div>

        <select
          aria-label="Filter orders by status"
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value as "all" | ApiOrderStatus)}
          className="h-10 self-start rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-sm text-deep-charcoal sm:self-auto"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading orders..." />
      ) : error ? (
        <ErrorState
          title="Unable to load orders"
          message={error}
          onRetry={() => {
            setLoading(true);
            setError(null);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-6 py-16 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
            <ShoppingCart className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-title-lg font-semibold text-deep-charcoal">
            No orders found
          </h3>
          <p className="mt-1 text-body-sm text-light-on-surface-variant">
            {statusFilter === "all"
              ? "No customer orders have been placed yet."
              : "No orders match the selected status filter."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-body-sm">
              <thead>
                <tr className="border-b border-light-outline-variant bg-warm-ivory text-label-md text-light-on-surface-variant">
                  <th className="px-5 py-3 font-semibold">Order #</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Fulfillment</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-surface-container-low">
                {orders.map((order) => {
                  const badge = ORDER_STATUS_BADGES[order.status];
                  return (
                    <tr key={order.id} className="hover:bg-warm-ivory/60">
                      <td className="px-5 py-3.5 font-semibold text-electric-blue tabular-nums">
                        <Link href={`/admin/orders/${order.id}`} className="hover:underline">
                          #{order.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-deep-charcoal">
                          {order.customer.fullName}
                        </p>
                        <p className="text-body-sm text-light-on-surface-variant">
                          {order.customer.email}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-light-on-surface-variant tabular-nums">
                        {formatIsoDate(order.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-deep-charcoal tabular-nums">
                        {formatCents(order.totalCents, order.currency)}
                      </td>
                      <td className="px-4 py-3.5 capitalize text-light-on-surface-variant">
                        {order.paymentStatus}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-label-sm ${badge.badgeClass}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link href={`/admin/orders/${order.id}`} className="text-label-md font-semibold text-electric-blue hover:underline">
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant px-4 py-3 text-body-sm">
              <span className="text-light-on-surface-variant tabular-nums">
                Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalItems} orders)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pagination.currentPage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    setLoading(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-light-outline-variant px-2.5 py-1 text-label-sm font-medium text-deep-charcoal disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={pagination.currentPage >= pagination.totalPages}
                  onClick={() => {
                    setPage((p) => p + 1);
                    setLoading(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-light-outline-variant px-2.5 py-1 text-label-sm font-medium text-deep-charcoal disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
