"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  Search,
  Users,
  X,
} from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { getInitials } from "@/data/account";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { ORDER_STATUS_BADGES, formatCents, formatIsoDate } from "@/lib/order-ui";
import {
  adminService,
  type ApiAdminCustomerDetail,
  type ApiAdminCustomerSummary,
} from "@/services/admin.service";
import type { ApiPagination } from "@/types/api";

const PAGE_SIZE = 10;

export function CustomersClient() {
  const [customers, setCustomers] = useState<ApiAdminCustomerSummary[]>([]);
  const [pagination, setPagination] = useState<ApiPagination | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiAdminCustomerDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    adminService
      .listCustomers(
        {
          page,
          pageSize: PAGE_SIZE,
          search: query.trim() || undefined,
          status: statusFilter,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        setCustomers(res.items);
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
        setError(getApiErrorMessage(err, "Unable to load customers."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [page, query, reloadKey, statusFilter]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    adminService
      .getCustomerById(selectedId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setDetail(res.customer);
        setDetailLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDetail(null);
          setDetailLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedId(null);
        setDetail(null);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedId]);

  function openDetail(id: string) {
    setSelectedId(id);
    setDetail(null);
    setDetailLoading(true);
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-headline-md font-semibold text-deep-charcoal">
          Customer Directory
        </h2>
        <p className="text-body-sm text-light-on-surface-variant tabular-nums">
          Registered customer accounts from Neon PostgreSQL
          {pagination ? ` (${pagination.totalItems} total)` : ""}.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4">
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
              setLoading(true);
            }}
            aria-label="Search customers by name or email"
            placeholder="Search name or email..."
            className="h-9 w-full rounded-[8px] border border-light-outline-variant bg-warm-ivory pl-9 pr-3 text-body-sm text-deep-charcoal focus:border-electric-blue focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "all" | "active" | "inactive");
            setPage(1);
            setLoading(true);
          }}
          className="h-9 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-sm text-deep-charcoal"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading customers..." />
      ) : error ? (
        <ErrorState
          title="Unable to load customers"
          message={error}
          onRetry={() => {
            setLoading(true);
            setError(null);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
          {customers.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
                <Users className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-title-lg font-semibold text-deep-charcoal">
                No customers found
              </h3>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">
                {query || statusFilter !== "all"
                  ? "Adjust your search or status filter."
                  : "No customer accounts have registered yet."}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-body-sm">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-warm-ivory text-label-md text-light-on-surface-variant">
                      <th className="px-5 py-3 font-semibold">Customer</th>
                      <th className="px-4 py-3 font-semibold">Joined</th>
                      <th className="px-4 py-3 font-semibold">Orders</th>
                      <th className="px-4 py-3 font-semibold">Total Spend</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-surface-container-low">
                    {customers.map((customer) => (
                      <tr key={customer.id} className="hover:bg-warm-ivory/60">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-light-primary-container text-label-sm font-semibold text-electric-blue">
                              {getInitials(customer.fullName)}
                            </span>
                            <div>
                              <p className="font-semibold text-deep-charcoal">
                                {customer.fullName}
                              </p>
                              <p className="text-body-sm text-light-on-surface-variant">
                                {customer.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-light-on-surface-variant tabular-nums">
                          {formatIsoDate(customer.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-deep-charcoal tabular-nums">
                          {customer.orderCount}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-deep-charcoal tabular-nums">
                          {formatCents(customer.totalSpentCents)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={
                              customer.isActive
                                ? "inline-flex rounded-full bg-light-success-container px-2.5 py-0.5 text-label-sm text-light-on-success-container"
                                : "inline-flex rounded-full bg-light-surface-container-low px-2.5 py-0.5 text-label-sm text-light-on-surface-variant"
                            }
                          >
                            {customer.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openDetail(customer.id)}
                            className="text-label-md font-semibold text-electric-blue hover:underline"
                          >
                            View Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant px-4 py-3 text-body-sm">
                  <span className="text-light-on-surface-variant tabular-nums">
                    Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalItems} customers)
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
            </>
          )}
        </div>
      )}

      {selectedId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cust-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => {
              setSelectedId(null);
              setDetail(null);
            }}
            aria-hidden="true"
            className="fixed inset-0 bg-surface-dark/50"
          />
          <div className="relative w-full max-w-lg space-y-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-6 shadow-[0_16px_48px_rgba(20,21,24,0.24)]">
            {detailLoading || !detail ? (
              <LoadingState label="Loading customer profile..." className="border-none py-8" />
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-electric-blue text-title-md font-semibold text-light-on-primary">
                      {getInitials(detail.fullName)}
                    </span>
                    <div>
                      <h3
                        id="cust-modal-title"
                        className="text-title-lg font-semibold text-deep-charcoal"
                      >
                        {detail.fullName}
                      </h3>
                      <p className="text-body-sm text-light-on-surface-variant">
                        Joined {formatIsoDate(detail.createdAt)} ·{" "}
                        {detail.isActive ? "Active" : "Inactive"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      setDetail(null);
                    }}
                    aria-label="Close customer profile"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-light-on-surface-variant hover:bg-light-surface-container-low"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[8px] border border-light-outline-variant bg-warm-ivory p-3">
                    <p className="text-label-sm text-light-on-surface-variant">Total Orders</p>
                    <p className="mt-0.5 text-headline-sm font-semibold text-deep-charcoal tabular-nums">
                      {detail.orderCount}
                    </p>
                  </div>
                  <div className="rounded-[8px] border border-light-outline-variant bg-warm-ivory p-3">
                    <p className="text-label-sm text-light-on-surface-variant">Total Spend</p>
                    <p className="mt-0.5 text-headline-sm font-semibold text-deep-charcoal tabular-nums">
                      {formatCents(detail.totalSpentCents)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-body-sm text-light-on-surface-variant">
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{detail.email}</span>
                  </p>
                  {detail.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="tabular-nums">{detail.phone}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-2 border-t border-light-outline-variant pt-4">
                  <h4 className="text-label-md font-semibold text-deep-charcoal">
                    Recent Orders
                  </h4>
                  {detail.recentOrders.length === 0 ? (
                    <p className="text-body-sm text-light-on-surface-variant">
                      No orders placed yet.
                    </p>
                  ) : (
                    <ul className="max-h-52 space-y-2 overflow-y-auto">
                      {detail.recentOrders.map((o) => {
                        const badge = ORDER_STATUS_BADGES[o.status];
                        return (
                          <li
                            key={o.id}
                            className="flex items-center justify-between rounded-[8px] border border-light-outline-variant px-3.5 py-2.5 text-body-sm"
                          >
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/admin/orders/${o.id}`}
                                onClick={() => {
                                  setSelectedId(null);
                                  setDetail(null);
                                }}
                                className="font-semibold text-electric-blue tabular-nums hover:underline"
                              >
                                #{o.orderNumber}
                              </Link>
                              <span className={`rounded-full px-2 py-0.5 text-[11px] ${badge.badgeClass}`}>
                                {badge.label}
                              </span>
                            </div>
                            <span className="font-semibold text-deep-charcoal tabular-nums">
                              {formatCents(o.totalCents, o.currency)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      setDetail(null);
                    }}
                    className="rounded-full border border-light-outline-variant px-5 py-2 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
