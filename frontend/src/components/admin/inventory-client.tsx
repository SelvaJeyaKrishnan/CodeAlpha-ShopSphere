"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  PackageX,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { FALLBACK_ORDER_IMAGE } from "@/lib/order-ui";
import { adminService } from "@/services/admin.service";
import type { ApiAdminProduct } from "@/types/api";
import { useAdmin } from "./admin-provider";

type StockFilter = "all" | "in_stock" | "low_stock" | "out_of_stock";

export function InventoryClient() {
  const { showToast } = useAdmin();

  const [products, setProducts] = useState<ApiAdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StockFilter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [customStock, setCustomStock] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    adminService
      .listProducts({ page: 1, pageSize: 50, sort: "stock" }, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setProducts(res.items);
        setLoadError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setLoadError(getApiErrorMessage(err, "Unable to load inventory."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const metrics = useMemo(() => {
    let totalUnits = 0;
    let lowCount = 0;
    let oosCount = 0;
    for (const p of products) {
      totalUnits += p.stockQuantity;
      if (p.stockStatus === "low_stock") lowCount += 1;
      else if (p.stockStatus === "out_of_stock") oosCount += 1;
    }
    return { totalUnits, lowCount, oosCount };
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== "all" && p.stockStatus !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [products, query, statusFilter]);

  async function updateStock(product: ApiAdminProduct, nextQty: number) {
    if (!Number.isFinite(nextQty) || nextQty < 0 || busyId) return;
    setBusyId(product.id);
    setActionError(null);
    try {
      const res = await adminService.updateProduct(product.id, {
        stockQuantity: Math.floor(nextQty),
      });
      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? res.product : item)),
      );
      showToast(
        `Updated ${res.product.sku} stock to ${res.product.stockQuantity}`,
      );
      setEditingId(null);
      setCustomStock("");
    } catch (err: unknown) {
      setActionError(getApiErrorMessage(err, "Unable to update stock level."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-headline-md font-semibold text-deep-charcoal">
          Inventory Control
        </h2>
        <p className="text-body-sm text-light-on-surface-variant">
          Live stock levels and atomic adjustments via <code className="text-xs">PATCH /api/v1/admin/products/:id</code>.
        </p>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
        >
          {actionError}
        </div>
      )}

      <section aria-label="Inventory metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
          <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
            <span>Total Units in Stock</span>
            <Boxes className="h-4 w-4 text-electric-blue" aria-hidden="true" />
          </div>
          <p className="mt-2 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
            {metrics.totalUnits}
          </p>
        </div>

        <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
          <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="h-4 w-4 text-on-champagne-gold" aria-hidden="true" />
          </div>
          <p className="mt-2 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
            {metrics.lowCount}
          </p>
        </div>

        <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
          <div className="flex items-center justify-between text-label-md text-light-on-surface-variant">
            <span>Out of Stock SKUs</span>
            <PackageX className="h-4 w-4 text-light-error" aria-hidden="true" />
          </div>
          <p className="mt-2 text-headline-lg font-semibold text-light-error tabular-nums">
            {metrics.oosCount}
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search inventory by SKU or name"
            placeholder="Search SKU or product name..."
            className="h-9 w-full rounded-[8px] border border-light-outline-variant bg-warm-ivory pl-9 pr-3 text-body-sm"
          />
        </div>

        <select
          aria-label="Filter inventory by stock status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StockFilter)}
          className="h-9 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3 text-body-sm text-deep-charcoal"
        >
          <option value="all">All Stock Status</option>
          <option value="out_of_stock">Out of Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="in_stock">In Stock</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading inventory..." />
      ) : loadError ? (
        <ErrorState
          title="Unable to load inventory"
          message={loadError}
          onRetry={() => {
            setLoading(true);
            setLoadError(null);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-body-sm">
              <thead>
                <tr className="border-b border-light-outline-variant bg-warm-ivory text-label-md text-light-on-surface-variant">
                  <th className="px-5 py-3 font-semibold">SKU &amp; Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Available</th>
                  <th className="px-4 py-3 font-semibold">Reorder At</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Stock Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-surface-container-low">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-light-on-surface-variant">
                      No inventory records match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((product) => {
                    const badge =
                      product.stockStatus === "out_of_stock"
                        ? { label: "Out of Stock", cls: "bg-light-error-container text-light-on-error-container" }
                        : product.stockStatus === "low_stock"
                          ? { label: "Low Stock", cls: "bg-champagne-gold/35 text-on-champagne-gold" }
                          : { label: "Healthy", cls: "bg-light-success-container text-light-on-success-container" };
                    const isEditing = editingId === product.id;
                    const isBusy = busyId === product.id;

                    return (
                      <tr key={product.id} className="hover:bg-warm-ivory/60">
                        <td className="px-5 py-3.5">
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
                            <div>
                              <p className="font-semibold text-deep-charcoal">{product.name}</p>
                              <p className="text-body-sm text-light-on-surface-variant tabular-nums">{product.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-deep-charcoal">{product.category.name}</td>
                        <td className={`px-4 py-3.5 font-semibold tabular-nums ${product.stockQuantity === 0 ? "text-light-error" : "text-deep-charcoal"}`}>
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                value={customStock}
                                onChange={(e) => setCustomStock(e.target.value)}
                                aria-label={`New stock quantity for ${product.name}`}
                                className="h-8 w-20 rounded-[6px] border border-electric-blue bg-light-surface-container-lowest px-2 text-body-sm tabular-nums"
                              />
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void updateStock(product, Number(customStock))}
                                className="rounded-[6px] bg-electric-blue px-2.5 py-1 text-label-sm font-semibold text-light-on-primary disabled:opacity-50"
                              >
                                Set
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setCustomStock("");
                                }}
                                className="rounded-[6px] border border-light-outline-variant px-2 py-1 text-label-sm text-light-on-surface-variant"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <span>{product.stockQuantity}</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-light-on-surface-variant tabular-nums">
                          {product.reorderThreshold}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-label-sm ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void updateStock(product, product.stockQuantity + 10)}
                              className="rounded-full bg-light-primary-container px-3 py-1 text-label-sm font-semibold text-electric-blue hover:bg-electric-blue hover:text-light-on-primary disabled:opacity-50"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setEditingId(product.id);
                                setCustomStock(String(product.stockQuantity));
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant px-3 py-1 text-label-sm font-semibold text-deep-charcoal hover:border-deep-charcoal disabled:opacity-50"
                            >
                              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                              <span>Adjust</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
