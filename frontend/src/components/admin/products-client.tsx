"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  PackageX,
  Plus,
  Search,
} from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { FALLBACK_ORDER_IMAGE, formatCents } from "@/lib/order-ui";
import { adminService } from "@/services/admin.service";
import { categoryService } from "@/services/category.service";
import type { ApiAdminProduct, ApiCategory, ApiPagination } from "@/types/api";
import { useAdmin } from "./admin-provider";
import { ConfirmDialog } from "./confirm-dialog";

type StockFilter = "all" | "in_stock" | "low_stock" | "out_of_stock" | "inactive";
type SortField = "newest" | "name" | "price_asc" | "price_desc" | "stock";

const PAGE_SIZE = 10;

export function ProductsClient() {
  const { showToast } = useAdmin();

  const [products, setProducts] = useState<ApiAdminProduct[]>([]);
  const [pagination, setPagination] = useState<ApiPagination | null>(null);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [sortBy, setSortBy] = useState<SortField>("newest");
  const [page, setPage] = useState(1);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    categoryService
      .listCategories(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setCategories(res.items);
      })
      .catch(() => {
        // Non-blocking filter metadata load.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    adminService
      .listProducts(
        {
          page,
          pageSize: PAGE_SIZE,
          search: query.trim() || undefined,
          categoryId: categoryId === "all" ? undefined : categoryId,
          isActive: stockFilter === "inactive" ? false : undefined,
          stockStatus:
            stockFilter === "all" || stockFilter === "inactive"
              ? "all"
              : stockFilter,
          sort: sortBy,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        setProducts(res.items);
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
        setError(getApiErrorMessage(err, "Unable to load admin catalog."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [categoryId, page, query, reloadKey, sortBy, stockFilter]);

  const deleteTarget = products.find((p) => p.id === deleteTargetId);

  function resetFilters() {
    setQuery("");
    setCategoryId("all");
    setStockFilter("all");
    setSortBy("newest");
    setPage(1);
    setLoading(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await adminService.deleteProduct(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.name}"`);
      setDeleteTargetId(null);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setDeleteTargetId(null);
      setActionError(
        getApiErrorMessage(
          err,
          "Unable to delete product. Products referenced by historical orders may be deactivated instead.",
        ),
      );
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-headline-md font-semibold text-deep-charcoal">
            All Catalog Products
          </h2>
          <p className="text-body-sm text-light-on-surface-variant tabular-nums">
            Live catalog managed in Neon PostgreSQL
            {pagination ? ` (${pagination.totalItems} items)` : ""}.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-electric-blue px-5 py-2.5 text-label-md font-semibold text-light-on-primary transition-opacity hover:opacity-90 sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Product</span>
        </Link>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
        >
          {actionError}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
              setLoading(true);
            }}
            aria-label="Search products by name or SKU"
            placeholder="Search name or SKU..."
            className="h-9 w-full rounded-[8px] border border-light-outline-variant bg-warm-ivory pl-9 pr-3 text-body-sm text-deep-charcoal focus:border-electric-blue focus:outline-none focus:ring-1 focus:ring-electric-blue"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
            setLoading(true);
          }}
          className="h-9 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-sm text-deep-charcoal"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by stock status"
          value={stockFilter}
          onChange={(e) => {
            setStockFilter(e.target.value as StockFilter);
            setPage(1);
            setLoading(true);
          }}
          className="h-9 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-sm text-deep-charcoal"
        >
          <option value="all">All Stock Status</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
          <option value="inactive">Inactive</option>
        </select>

        <select
          aria-label="Sort products"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value as SortField);
            setPage(1);
            setLoading(true);
          }}
          className="h-9 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-sm text-deep-charcoal"
        >
          <option value="newest">Sort: Newest</option>
          <option value="name">Sort: Name</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="stock">Stock: Low to High</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading catalog products..." />
      ) : error ? (
        <ErrorState
          title="Unable to load products"
          message={error}
          onRetry={() => {
            setLoading(true);
            setError(null);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
                <PackageX className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-title-lg font-semibold text-deep-charcoal">
                No matching products
              </h3>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">
                Adjust your search or filters, or add a new product.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-body-sm">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-warm-ivory text-label-md text-light-on-surface-variant">
                      <th className="px-5 py-3 font-semibold">Product</th>
                      <th className="px-3 py-3 font-semibold">SKU</th>
                      <th className="px-3 py-3 font-semibold">Category</th>
                      <th className="px-3 py-3 font-semibold">Price</th>
                      <th className="px-3 py-3 font-semibold">Stock</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-surface-container-low">
                    {products.map((product) => {
                      const badge = !product.isActive
                        ? { label: "Inactive", cls: "bg-light-surface-container-low text-light-on-surface-variant" }
                        : product.stockStatus === "out_of_stock"
                          ? { label: "Out of Stock", cls: "bg-light-error-container text-light-on-error-container" }
                          : product.stockStatus === "low_stock"
                            ? { label: "Low Stock", cls: "bg-light-primary-container text-light-on-primary-container" }
                            : { label: "Active", cls: "bg-light-success-container text-light-on-success-container" };

                      return (
                        <tr key={product.id} className="hover:bg-warm-ivory/60">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest">
                                <Image
                                  src={product.imageUrls[0] ?? FALLBACK_ORDER_IMAGE}
                                  alt={product.name}
                                  fill
                                  sizes="40px"
                                  className="object-contain p-1"
                                />
                              </div>
                              <span className="font-semibold text-deep-charcoal">
                                {product.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-light-on-surface-variant tabular-nums">
                            {product.sku}
                          </td>
                          <td className="px-3 py-3 text-deep-charcoal">
                            {product.category.name}
                          </td>
                          <td className="px-3 py-3 font-semibold text-deep-charcoal tabular-nums">
                            {formatCents(product.priceCents)}
                          </td>
                          <td
                            className={`px-3 py-3 font-medium tabular-nums ${
                              product.stockQuantity === 0 ? "text-light-error" : "text-deep-charcoal"
                            }`}
                          >
                            {product.stockQuantity}
                          </td>
                          <td className="px-3 py-3">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-label-sm ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-3 text-label-md font-semibold">
                              <Link
                                href={`/admin/products/${product.id}/edit`}
                                className="text-electric-blue hover:underline"
                              >
                                Edit
                              </Link>
                              <button
                                type="button"
                                onClick={() => setDeleteTargetId(product.id)}
                                className="text-light-error hover:underline"
                              >
                                Delete
                              </button>
                            </div>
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
                    Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalItems} products)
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        description={`Permanently delete "${deleteTarget?.name ?? ""}"? Historical orders remain protected.`}
        confirmLabel="Delete Product"
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
