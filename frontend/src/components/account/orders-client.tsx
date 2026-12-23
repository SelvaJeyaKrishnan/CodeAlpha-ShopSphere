"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, PackageSearch } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  FALLBACK_ORDER_IMAGE,
  ORDER_STATUS_BADGES,
  formatCents,
  formatIsoDate,
} from "@/lib/order-ui";
import { orderService } from "@/services/order.service";
import type { ApiOrder, ApiOrderStatus, ApiPagination } from "@/types/api";

type FilterValue = "all" | ApiOrderStatus;

const FILTER_TABS: Array<{ value: FilterValue; label: string }> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export function OrdersClient() {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [pagination, setPagination] = useState<ApiPagination | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterValue>("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    orderService
      .listOrders(
        {
          page,
          pageSize: 10,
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
        setError(getApiErrorMessage(err, "Unable to load your order history."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [page, statusFilter, reloadKey]);

  function handleFilterChange(next: FilterValue) {
    setStatusFilter(next);
    setPage(1);
    setLoading(true);
    setError(null);
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    setLoading(true);
    setError(null);
  }

  function handleRetry() {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }

  return (
    <div className="space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
      >
        <Link href="/" className="hover:text-deep-charcoal">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/account" className="hover:text-deep-charcoal">
          Account
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-deep-charcoal">Order History</span>
      </nav>

      <section className="space-y-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8">
        <div className="space-y-4 border-b border-light-outline-variant pb-5">
          <div>
            <h1 className="text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
              Order History
            </h1>
            <p className="mt-1 text-body-md text-light-on-surface-variant">
              View your ShopSphere orders, fulfillment status, and item snapshots.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter orders by status"
            className="flex flex-wrap gap-2"
          >
            {FILTER_TABS.map((tab) => {
              const active = tab.value === statusFilter;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleFilterChange(tab.value)}
                  className={
                    active
                      ? "rounded-full bg-electric-blue px-3.5 py-1.5 text-label-sm font-semibold text-light-on-primary"
                      : "rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-1.5 text-label-sm font-medium text-light-on-surface-variant transition-colors hover:border-deep-charcoal hover:text-deep-charcoal"
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading your orders..." />
        ) : error ? (
          <ErrorState
            title="Unable to load orders"
            message={error}
            onRetry={handleRetry}
          />
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-light-outline-variant bg-warm-ivory px-6 py-14 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
              <PackageSearch className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-title-lg font-semibold text-deep-charcoal">
              {statusFilter === "all"
                ? "No orders yet"
                : "No orders in this status"}
            </h2>
            <p className="mt-1 max-w-sm text-body-sm text-light-on-surface-variant">
              {statusFilter === "all"
                ? "Orders you place during checkout will appear here."
                : "There are no orders matching the selected status filter."}
            </p>
            {statusFilter === "all" ? (
              <Link
                href="/shop"
                className="mt-5 rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90"
              >
                Browse Products
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => handleFilterChange("all")}
                className="mt-5 rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90"
              >
                Show All Orders
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-body-sm">
                <thead>
                  <tr className="border-b border-light-outline-variant text-label-md text-light-on-surface-variant">
                    <th className="pb-3 font-semibold">Order</th>
                    <th className="pb-3 font-semibold">Date</th>
                    <th className="pb-3 font-semibold">Total</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-surface-container-low">
                  {orders.map((order) => {
                    const firstItem = order.items[0];
                    const extraCount = order.items.length - 1;
                    const meta = ORDER_STATUS_BADGES[order.status];
                    return (
                      <tr key={order.id}>
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            {firstItem && (
                              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest">
                                <Image
                                  src={firstItem.imageUrl ?? FALLBACK_ORDER_IMAGE}
                                  alt={firstItem.productName}
                                  fill
                                  sizes="48px"
                                  className="object-contain p-1"
                                />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-title-md font-semibold text-deep-charcoal tabular-nums">
                                #{order.orderNumber}
                              </p>
                              <p className="max-w-[220px] truncate text-body-sm text-light-on-surface-variant">
                                {firstItem?.productName ?? "Order item"}
                                {extraCount > 0 ? ` + ${extraCount} more` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 pr-4 text-light-on-surface-variant tabular-nums">
                          {formatIsoDate(order.createdAt)}
                        </td>
                        <td className="py-4 pr-4 font-semibold text-deep-charcoal tabular-nums">
                          {formatCents(order.totalCents, order.currency)}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-label-sm ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          <Link
                            href={`/account/orders/${order.id}`}
                            className="inline-flex items-center justify-center rounded-full border border-light-outline-variant px-4 py-1.5 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
                          >
                            View Order
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-light-outline-variant pt-4 text-body-sm">
                <p className="text-light-on-surface-variant tabular-nums">
                  Page {pagination.currentPage} of {pagination.totalPages} (
                  {pagination.totalItems} total)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.currentPage <= 1}
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant px-3.5 py-1.5 text-label-sm font-semibold text-deep-charcoal disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={pagination.currentPage >= pagination.totalPages}
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant px-3.5 py-1.5 text-label-sm font-semibold text-deep-charcoal disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
