"use client";

import { useEffect, useState } from "react";
import {
  DollarSign,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { ORDER_STATUS_BADGES, formatCents } from "@/lib/order-ui";
import {
  adminService,
  type ApiAdminAnalytics,
} from "@/services/admin.service";
import type { ApiOrderStatus } from "@/types/api";

const PERIOD_OPTIONS: Array<{ key: 7 | 30 | 90; label: string }> = [
  { key: 7, label: "7 Days" },
  { key: 30, label: "30 Days" },
  { key: 90, label: "90 Days" },
];

const ALL_STATUSES: ApiOrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export function AnalyticsClient() {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<ApiAdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminService
      .getAnalytics(days, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setData(res.analytics);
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
        setError(getApiErrorMessage(err, "Unable to load analytics."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [days, reloadKey]);

  const maxBar = data
    ? Math.max(1, ...data.salesTrend.map((b) => b.revenueCents))
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-headline-md font-semibold text-deep-charcoal">
            Store Analytics
          </h2>
          <p className="text-body-sm text-light-on-surface-variant">
            Live database aggregations from Neon PostgreSQL ({days}-day trend window).
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics time period"
          className="inline-flex rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-1"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = opt.key === days;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setDays(opt.key);
                  setLoading(true);
                }}
                className={
                  active
                    ? "rounded-[6px] bg-electric-blue px-3 py-1.5 text-label-sm font-semibold text-light-on-primary"
                    : "rounded-[6px] px-3 py-1.5 text-label-sm font-medium text-light-on-surface-variant hover:text-deep-charcoal"
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading live analytics..." />
      ) : error || !data ? (
        <ErrorState
          title="Unable to load analytics"
          message={error ?? "Please verify your admin session and try again."}
          onRetry={() => {
            setLoading(true);
            setError(null);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : (
        <>
          <p className="text-body-sm text-light-on-surface-variant">
            Revenue definition: {data.revenueDefinition}
          </p>

          <section
            aria-label="Analytics KPIs"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
              <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
                <span>Eligible Revenue</span>
                <DollarSign className="h-4 w-4 text-electric-blue" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
                {formatCents(data.totals.revenueCents)}
              </p>
              <p className="mt-1 text-body-sm text-light-on-surface-variant tabular-nums">
                {data.totals.eligibleOrdersCount} eligible orders
              </p>
            </div>

            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
              <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
                <span>Total Orders</span>
                <ShoppingBag className="h-4 w-4 text-electric-blue" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
                {data.totals.totalOrders}
              </p>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">
                All statuses included
              </p>
            </div>

            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
              <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
                <span>Average Order Value</span>
                <Package className="h-4 w-4 text-electric-blue" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
                {formatCents(data.totals.averageOrderValueCents)}
              </p>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">
                Eligible orders only
              </p>
            </div>

            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
              <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
                <span>Registered Customers</span>
                <Users className="h-4 w-4 text-electric-blue" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
                {data.totals.totalCustomers}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Sales Trend */}
            <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 xl:col-span-7">
              <h3 className="text-title-lg font-semibold text-deep-charcoal">
                Sales Trend (Last {data.periodDays} Days)
              </h3>
              {data.salesTrend.length === 0 ? (
                <p className="mt-6 rounded-[8px] border border-dashed border-light-outline-variant bg-warm-ivory p-8 text-center text-body-sm text-light-on-surface-variant">
                  No eligible orders recorded in the last {data.periodDays} days.
                </p>
              ) : (
                <div className="mt-6 flex h-56 items-end gap-2 overflow-x-auto pb-1">
                  {data.salesTrend.map((point) => {
                    const heightPct = Math.max(
                      8,
                      Math.round((point.revenueCents / maxBar) * 100),
                    );
                    return (
                      <div
                        key={point.date}
                        className="flex h-full min-w-[44px] flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <span className="text-[11px] font-medium text-light-on-surface-variant tabular-nums">
                          {formatCents(point.revenueCents)}
                        </span>
                        <div className="flex h-36 w-full max-w-12 items-end">
                          <div
                            title={`${point.date}: ${formatCents(point.revenueCents)} (${point.orders} orders)`}
                            className="w-full rounded-t-[6px] bg-electric-blue"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-light-on-surface-variant tabular-nums">
                          {point.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Order Status Breakdown */}
            <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 xl:col-span-5">
              <h3 className="text-title-lg font-semibold text-deep-charcoal">
                Order Status Breakdown
              </h3>
              <ul className="space-y-2.5 text-body-sm">
                {ALL_STATUSES.map((status) => {
                  const badge = ORDER_STATUS_BADGES[status];
                  const count = data.orderStatusBreakdown[status];
                  return (
                    <li
                      key={status}
                      className="flex items-center justify-between rounded-[8px] border border-light-outline-variant px-3.5 py-2.5"
                    >
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-label-sm ${badge.badgeClass}`}>
                        {badge.label}
                      </span>
                      <span className="font-semibold text-deep-charcoal tabular-nums">
                        {count}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {/* Best-Selling Products */}
          <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
            <h3 className="text-title-lg font-semibold text-deep-charcoal">
              Best-Selling Products
            </h3>
            {data.bestSellingProducts.length === 0 ? (
              <p className="mt-4 rounded-[8px] border border-dashed border-light-outline-variant bg-warm-ivory p-6 text-center text-body-sm text-light-on-surface-variant">
                No product sales recorded yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-body-sm">
                  <thead>
                    <tr className="border-b border-light-outline-variant text-label-md text-light-on-surface-variant">
                      <th className="pb-3 font-semibold">Product</th>
                      <th className="pb-3 font-semibold">SKU</th>
                      <th className="pb-3 font-semibold">Units Sold</th>
                      <th className="pb-3 text-right font-semibold">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-surface-container-low">
                    {data.bestSellingProducts.map((item) => (
                      <tr key={`${item.productId}-${item.sku ?? ""}`}>
                        <td className="py-3 font-semibold text-deep-charcoal">
                          {item.productName}
                        </td>
                        <td className="py-3 text-light-on-surface-variant tabular-nums">
                          {item.sku ?? "—"}
                        </td>
                        <td className="py-3 font-medium text-deep-charcoal tabular-nums">
                          {item.unitsSold}
                        </td>
                        <td className="py-3 text-right font-semibold text-deep-charcoal tabular-nums">
                          {formatCents(item.revenueCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
