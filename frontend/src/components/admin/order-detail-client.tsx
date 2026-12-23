"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Mail,
  MapPin,
  PackageX,
  Phone,
  Printer,
} from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ALLOWED_ADMIN_ORDER_TRANSITIONS } from "@/lib/admin-order-ui";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  FALLBACK_ORDER_IMAGE,
  ORDER_STATUS_BADGES,
  countryCodeToName,
  formatCents,
  formatIsoDate,
  getPaymentStatusDisplay,
} from "@/lib/order-ui";
import { adminService } from "@/services/admin.service";
import type { ApiAdminOrder, ApiOrderStatus } from "@/types/api";
import { useAdmin } from "./admin-provider";

export function OrderDetailClient({ orderId }: { orderId: string }) {
  const { showToast } = useAdmin();

  const [order, setOrder] = useState<ApiAdminOrder | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedStatus, setSelectedStatus] = useState<ApiOrderStatus>("pending");
  const [trackingNote, setTrackingNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    adminService
      .getOrderById(orderId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setOrder(res.order);
        setSelectedStatus(res.order.status);
        setTrackingNote(res.order.trackingNote ?? "");
        setNotFound(false);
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
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          setError(null);
        } else {
          setError(getApiErrorMessage(err, "Unable to load order details."));
        }
        setLoading(false);
      });

    return () => controller.abort();
  }, [orderId, reloadKey]);

  async function handleSaveStatus() {
    if (!order || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await adminService.updateOrderStatus(order.id, {
        status: selectedStatus,
        trackingNote: trackingNote.trim() || null,
      });
      setOrder(res.order);
      setSelectedStatus(res.order.status);
      setTrackingNote(res.order.trackingNote ?? "");
      showToast(`Updated order #${res.order.orderNumber} to ${ORDER_STATUS_BADGES[res.order.status].label}`);
    } catch (err: unknown) {
      setSaveError(getApiErrorMessage(err, "Unable to update order status."));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading order details..." />;

  if (error) {
    return (
      <ErrorState
        title="Unable to load order details"
        message={error}
        onRetry={() => {
          setLoading(true);
          setError(null);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  if (notFound || !order) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-6 py-16 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
          <PackageX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-title-lg font-semibold text-deep-charcoal">
          Order not found
        </h2>
        <p className="mt-1 max-w-sm text-body-sm text-light-on-surface-variant">
          No order matched ID &ldquo;{orderId}&rdquo;.
        </p>
        <Link
          href="/admin/orders"
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Orders</span>
        </Link>
      </div>
    );
  }

  const badge = ORDER_STATUS_BADGES[order.status];
  const allowedNext = ALLOWED_ADMIN_ORDER_TRANSITIONS[order.status];
  const statusOptions: ApiOrderStatus[] = [order.status, ...allowedNext];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-label-md font-medium text-light-on-surface-variant hover:text-deep-charcoal"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Orders</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-headline-md font-semibold text-deep-charcoal tabular-nums">
              Order #{order.orderNumber}
            </h2>
            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-label-sm ${badge.badgeClass}`}>
              {badge.label}
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant">
            Placed {formatIsoDate(order.createdAt)} · Delivery: {order.deliveryMethod}
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-5 py-2 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal print:hidden sm:self-auto"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print Invoice</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
            <div className="border-b border-light-outline-variant px-5 py-4 sm:px-6">
              <h3 className="text-title-lg font-semibold text-deep-charcoal">
                Order Items
              </h3>
            </div>
            <ul className="divide-y divide-light-surface-container-low">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[8px] border border-light-outline-variant bg-warm-ivory">
                      <Image
                        src={item.imageUrl ?? FALLBACK_ORDER_IMAGE}
                        alt={item.productName}
                        fill
                        sizes="56px"
                        className="object-contain p-1.5"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-label-lg font-semibold text-deep-charcoal">
                        {item.productName}
                      </p>
                      <p className="text-body-sm text-light-on-surface-variant">
                        {[item.variantLabel, item.sku ? `SKU: ${item.sku}` : null]
                          .filter(Boolean)
                          .join(" · ") || "Standard"}
                      </p>
                      <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                        Qty: {item.quantity} × {formatCents(item.unitPriceCents, order.currency)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-label-lg font-semibold text-deep-charcoal tabular-nums">
                    {formatCents(item.lineTotalCents, order.currency)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-2 border-t border-light-outline-variant bg-warm-ivory/60 px-5 py-4 text-body-sm sm:px-6 tabular-nums">
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Subtotal</span>
                <span className="font-medium text-deep-charcoal">
                  {formatCents(order.subtotalCents, order.currency)}
                </span>
              </div>
              {order.discountCents > 0 && (
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Discount</span>
                  <span className="font-medium text-light-success">
                    -{formatCents(order.discountCents, order.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Shipping</span>
                <span className="font-medium text-deep-charcoal">
                  {order.shippingCents === 0 ? "Free" : formatCents(order.shippingCents, order.currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-light-outline-variant pt-2 text-title-md font-semibold text-deep-charcoal">
                <span>Total</span>
                <span>{formatCents(order.totalCents, order.currency)}</span>
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 print:hidden">
            <h3 className="text-title-lg font-semibold text-deep-charcoal">
              Order Status Control
            </h3>

            {allowedNext.length === 0 ? (
              <p className="rounded-[8px] bg-warm-ivory p-3 text-body-sm text-light-on-surface-variant">
                This order is in a terminal state ({badge.label}) and cannot transition further.
              </p>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="order-status-select" className="block text-label-md font-semibold text-deep-charcoal">
                    Fulfillment Status
                  </label>
                  <select
                    id="order-status-select"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value as ApiOrderStatus)}
                    className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md text-deep-charcoal"
                  >
                    {statusOptions.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_BADGES[st].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="order-tracking-note" className="block text-label-md font-semibold text-deep-charcoal">
                    Tracking Note (Optional)
                  </label>
                  <input
                    id="order-tracking-note"
                    type="text"
                    value={trackingNote}
                    onChange={(e) => setTrackingNote(e.target.value)}
                    placeholder="e.g., Dispatched via DHL"
                    className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-sm"
                  />
                </div>

                {saveError && (
                  <p role="alert" className="text-body-sm text-light-error">
                    {saveError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveStatus()}
                  className="w-full rounded-full bg-electric-blue px-5 py-2.5 text-label-md font-semibold text-light-on-primary hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Fulfillment Update"}
                </button>
              </>
            )}
          </section>

          <section className="space-y-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
            <h3 className="text-title-lg font-semibold text-deep-charcoal">
              Customer Details
            </h3>
            <p className="text-label-lg font-semibold text-deep-charcoal">
              {order.customer.fullName}
            </p>
            <div className="space-y-1.5 text-body-sm text-light-on-surface-variant">
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{order.customer.email}</span>
              </p>
              {order.customer.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">{order.customer.phone}</span>
                </p>
              )}
            </div>
            <div className="border-t border-light-outline-variant pt-3 text-body-sm">
              <p className="text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                Payment Record
              </p>
              <p className="mt-0.5 font-medium text-deep-charcoal">
                {order.paymentMethodLabel ?? "Simulated payment"}
              </p>
              <p className="text-light-on-surface-variant">
                {getPaymentStatusDisplay(order.paymentStatus)}
              </p>
            </div>
          </section>

          {order.shippingAddressSnapshot && (
            <section className="space-y-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
              <h3 className="text-title-lg font-semibold text-deep-charcoal">
                Shipping Address
              </h3>
              <div className="flex items-start gap-2.5 text-body-sm text-light-on-surface-variant">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <address className="not-italic leading-relaxed">
                  <span className="block font-medium text-deep-charcoal">
                    {order.shippingAddressSnapshot.recipientName}
                  </span>
                  <span className="block">
                    {order.shippingAddressSnapshot.line1}
                    {order.shippingAddressSnapshot.line2
                      ? `, ${order.shippingAddressSnapshot.line2}`
                      : ""}
                  </span>
                  <span className="block">
                    {order.shippingAddressSnapshot.city}
                    {order.shippingAddressSnapshot.state
                      ? `, ${order.shippingAddressSnapshot.state}`
                      : ""}{" "}
                    {order.shippingAddressSnapshot.postalCode}
                  </span>
                  <span className="block">
                    {countryCodeToName(order.shippingAddressSnapshot.countryCode)}
                  </span>
                </address>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
