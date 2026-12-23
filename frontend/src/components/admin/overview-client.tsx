"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DollarSign, Package, ShoppingCart, Users } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  FALLBACK_ORDER_IMAGE,
  ORDER_STATUS_BADGES,
  formatCents,
  formatIsoDate,
} from "@/lib/order-ui";
import { adminService } from "@/services/admin.service";
import type { ApiAdminOrder, ApiAdminProduct } from "@/types/api";

interface OverviewData {
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: ApiAdminProduct[];
  lowStockCount: number;
  totalOrders: number;
  totalCustomers: number;
  recentOrders: ApiAdminOrder[];
  activeOrdersRevenueCents: number;
}

export function OverviewClient() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      adminService.listProducts({ page: 1, pageSize: 50 }, controller.signal),
      adminService.listOrders({ page: 1, pageSize: 20 }, controller.signal),
      adminService.getAnalytics(30, controller.signal),
    ])
      .then(([productsRes, ordersRes, analyticsRes]) => {
        if (controller.signal.aborted) return;
        const lowStockProducts = productsRes.items.filter(
          (p) => p.stockStatus !== "in_stock",
        );
        const activeProducts = productsRes.items.filter((p) => p.isActive).length;

        setData({
          totalProducts: productsRes.pagination.totalItems,
          activeProducts,
          lowStockProducts,
          lowStockCount: lowStockProducts.length,
          totalOrders: analyticsRes.analytics.totals.totalOrders,
          totalCustomers: analyticsRes.analytics.totals.totalCustomers,
          recentOrders: ordersRes.items.slice(0, 5),
          activeOrdersRevenueCents: analyticsRes.analytics.totals.revenueCents,
        });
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
        setError(
          getApiErrorMessage(err, "Unable to load store overview metrics."),
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  if (loading) {
    return <LoadingState label="Loading live store overview..." />;
  }

  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load admin overview"
        message={error ?? "Please verify your admin session and try again."}
        onRetry={() => {
          setLoading(true);
          setError(null);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <section
        aria-label="Store KPIs"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Link
          href="/admin/orders"
          className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 transition-colors hover:border-deep-charcoal"
        >
          <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
            <span>Recent Active Revenue</span>
            <DollarSign className="h-4 w-4 text-electric-blue" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2 tabular-nums">
            <span className="text-headline-lg font-semibold text-deep-charcoal">
              {formatCents(data.activeOrdersRevenueCents)}
            </span>
          </div>
          <p className="mt-1 text-body-sm text-light-on-surface-variant">
            From latest {data.recentOrders.length > 0 ? "orders" : "0 orders"} (excl. cancelled)
          </p>
        </Link>

        <Link
          href="/admin/orders"
          className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 transition-colors hover:border-deep-charcoal"
        >
          <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
            <span>Total Orders</span>
            <ShoppingCart className="h-4 w-4 text-electric-blue" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2 tabular-nums">
            <span className="text-headline-lg font-semibold text-deep-charcoal">
              {data.totalOrders}
            </span>
          </div>
          <p className="mt-1 text-body-sm text-light-on-surface-variant">
            Click to manage fulfillment
          </p>
        </Link>

        <Link
          href="/admin/customers"
          className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 transition-colors hover:border-deep-charcoal"
        >
          <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
            <span>Registered Customers</span>
            <Users className="h-4 w-4 text-electric-blue" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2 tabular-nums">
            <span className="text-headline-lg font-semibold text-deep-charcoal">
              {data.totalCustomers}
            </span>
          </div>
          <p className="mt-1 text-body-sm text-light-on-surface-variant">
            View customer directory
          </p>
        </Link>

        <Link
          href="/admin/products"
          className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 transition-colors hover:border-deep-charcoal"
        >
          <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
            <span>Active Products</span>
            <Package className="h-4 w-4 text-electric-blue" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2 tabular-nums">
            <span className="text-headline-lg font-semibold text-deep-charcoal">
              {data.activeProducts}
            </span>
            <span className="rounded-full bg-light-error-container px-2 py-0.5 text-label-sm text-light-on-error-container">
              {data.lowStockCount} Low / OOS
            </span>
          </div>
          <p className="mt-1 text-body-sm text-light-on-surface-variant tabular-nums">
            {data.totalProducts} total catalog items
          </p>
        </Link>
      </section>

      {/* Low-Stock Alerts + Recent Orders */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section
          aria-labelledby="low-stock-heading"
          className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 xl:col-span-5"
        >
          <div className="flex items-baseline justify-between">
            <h2
              id="low-stock-heading"
              className="text-title-lg font-semibold text-deep-charcoal"
            >
              Low-Stock &amp; OOS Alerts
            </h2>
            <Link
              href="/admin/inventory"
              className="text-label-md font-semibold text-electric-blue hover:underline"
            >
              Manage
            </Link>
          </div>

          {data.lowStockProducts.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-light-outline-variant bg-warm-ivory p-5 text-center text-body-sm text-light-on-surface-variant">
              All products are above their reorder threshold.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.lowStockProducts.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-[8px] border border-light-outline-variant p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest">
                      <Image
                        src={item.imageUrls[0] ?? FALLBACK_ORDER_IMAGE}
                        alt={item.name}
                        fill
                        sizes="40px"
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-label-md font-semibold text-deep-charcoal">
                        {item.name}
                      </p>
                      <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                        {item.sku}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-light-error-container px-2.5 py-0.5 text-label-sm tabular-nums text-light-on-error-container">
                    {item.stockQuantity === 0 ? "OOS" : `${item.stockQuantity} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Orders Table */}
        <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest xl:col-span-7">
          <div className="flex items-baseline justify-between border-b border-light-outline-variant px-5 py-4 sm:px-6">
            <h2 className="text-title-lg font-semibold text-deep-charcoal">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-label-md font-semibold text-electric-blue hover:underline"
            >
              View All Orders
            </Link>
          </div>

          {data.recentOrders.length === 0 ? (
            <div className="p-8 text-center text-body-sm text-light-on-surface-variant">
              No orders have been placed yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-body-sm">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-warm-ivory text-label-md text-light-on-surface-variant">
                    <th className="px-5 py-3 font-semibold">Order</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-surface-container-low">
                  {data.recentOrders.map((order) => {
                    const badge = ORDER_STATUS_BADGES[order.status];
                    return (
                      <tr key={order.id} className="hover:bg-warm-ivory/60">
                        <td className="px-5 py-3.5">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="font-semibold text-electric-blue tabular-nums hover:underline"
                          >
                            #{order.orderNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-deep-charcoal">
                          {order.customer.fullName}
                        </td>
                        <td className="px-4 py-3.5 text-light-on-surface-variant tabular-nums">
                          {formatIsoDate(order.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-deep-charcoal tabular-nums">
                          {formatCents(order.totalCents, order.currency)}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-label-sm ${badge.badgeClass}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
