"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clock,
  PackageSearch,
  Truck,
  XCircle,
} from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  FALLBACK_ORDER_IMAGE,
  ORDER_STATUS_BADGES,
  countryCodeToName,
  formatCents,
  formatIsoDate,
  getPaymentStatusDisplay,
  isCancellableOrderStatus,
} from "@/lib/order-ui";
import { orderService } from "@/services/order.service";
import type { ApiOrder } from "@/types/api";

function buildTimeline(order: ApiOrder) {
  if (order.status === "cancelled" || order.status === "refunded") {
    return [
      { label: "Order Placed", detail: formatIsoDate(order.createdAt), state: "completed" as const },
      {
        label: order.status === "refunded" ? "Refunded" : "Cancelled",
        detail: formatIsoDate(order.updatedAt),
        state: "cancelled" as const,
      },
    ];
  }

  const rank: Record<ApiOrder["status"], number> = {
    pending: 0,
    confirmed: 1,
    processing: 2,
    shipped: 3,
    delivered: 4,
    cancelled: -1,
    refunded: -1,
  };
  const current = rank[order.status];
  const steps = [
    { label: "Order Placed", detail: formatIsoDate(order.createdAt) },
    { label: "Confirmed", detail: current >= 1 ? "Confirmed" : "Awaiting confirmation" },
    { label: "Processing", detail: current >= 2 ? "Preparing items" : "Pending" },
    { label: "Shipped", detail: order.trackingNote ?? (current >= 3 ? "In transit" : "Pending") },
    { label: "Delivered", detail: current >= 4 ? "Completed" : "Pending" },
  ];

  return steps.map((step, idx) => ({
    ...step,
    state:
      idx < current
        ? ("completed" as const)
        : idx === current
          ? ("current" as const)
          : ("upcoming" as const),
  }));
}

export function OrderDetailClient({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    orderService
      .getOrderById(orderId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setOrder(res.order);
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

  async function handleCancelOrder() {
    if (!order || cancelling) return;
    setCancelling(true);
    setCancelError(null);
    try {
      const res = await orderService.cancelOrder(order.id);
      setOrder(res.order);
      setConfirmCancelOpen(false);
    } catch (err: unknown) {
      setCancelError(
        getApiErrorMessage(err, "Unable to cancel this order."),
      );
    } finally {
      setCancelling(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setReloadKey((k) => k + 1);
  }

  if (loading) {
    return <LoadingState label="Loading order details..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load order details"
        message={error}
        onRetry={handleRetry}
      />
    );
  }

  if (notFound || !order) {
    return (
      <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-10 text-center">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
          <PackageSearch className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-headline-md font-semibold text-deep-charcoal">
          Order not found
        </h1>
        <p className="mt-1.5 text-body-md text-light-on-surface-variant">
          We couldn&apos;t find an order matching &ldquo;{orderId}&rdquo; in your
          account.
        </p>
        <Link
          href="/account/orders"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-electric-blue px-6 py-2.5 text-label-lg font-semibold text-light-on-primary hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Order History</span>
        </Link>
      </div>
    );
  }

  const meta = ORDER_STATUS_BADGES[order.status];
  const timeline = buildTimeline(order);
  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const canCancel = isCancellableOrderStatus(order.status);

  return (
    <div className="space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-body-sm text-light-on-surface-variant"
      >
        <Link href="/" className="hover:text-deep-charcoal">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/account/orders" className="hover:text-deep-charcoal">
          Order History
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-deep-charcoal tabular-nums">
          #{order.orderNumber}
        </span>
      </nav>

      {/* Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-headline-md font-semibold text-deep-charcoal tabular-nums lg:text-headline-lg">
              Order #{order.orderNumber}
            </h1>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-label-sm ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
          </div>
          <p className="mt-1 text-body-sm text-light-on-surface-variant tabular-nums lg:text-body-md">
            Placed on {formatIsoDate(order.createdAt)} · Delivery:{" "}
            {order.deliveryMethod === "express" ? "Express" : "Standard"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canCancel && !confirmCancelOpen && (
            <button
              type="button"
              onClick={() => {
                setCancelError(null);
                setConfirmCancelOpen(true);
              }}
              className="inline-flex items-center justify-center rounded-full border border-light-error/50 bg-light-surface-container-lowest px-5 py-2 text-label-md font-semibold text-light-error transition-colors hover:bg-light-error-container/40"
            >
              Cancel Order
            </button>
          )}
          <Link
            href="/account/orders"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-5 py-2 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Orders</span>
          </Link>
        </div>
      </div>

      {confirmCancelOpen && (
        <div
          role="alertdialog"
          aria-labelledby="cancel-order-title"
          className="space-y-3 rounded-lg border border-light-error/30 bg-light-error-container/30 p-5"
        >
          <h2
            id="cancel-order-title"
            className="text-title-md font-semibold text-deep-charcoal"
          >
            Cancel order #{order.orderNumber}?
          </h2>
          <p className="text-body-sm text-light-on-surface-variant">
            This will cancel your order and atomically restore product inventory
            if permitted by order status. This action cannot be undone.
          </p>
          {cancelError && (
            <p role="alert" className="text-body-sm font-medium text-light-error">
              {cancelError}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={cancelling}
              onClick={() => void handleCancelOrder()}
              className="inline-flex items-center justify-center rounded-full bg-light-error px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90 disabled:opacity-60"
            >
              {cancelling ? "Cancelling..." : "Confirm Cancellation"}
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={() => setConfirmCancelOpen(false)}
              className="inline-flex items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-5 py-2 text-label-md font-semibold text-deep-charcoal"
            >
              Keep Order
            </button>
          </div>
        </div>
      )}

      {/* Fulfillment Timeline */}
      <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
        <h2 className="text-title-lg font-semibold text-deep-charcoal">
          Order Timeline
        </h2>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {timeline.map((step) => {
            const Icon =
              step.state === "completed"
                ? Check
                : step.state === "cancelled"
                  ? XCircle
                  : step.state === "current"
                    ? Truck
                    : Clock;
            return (
              <li key={step.label} className="flex items-start gap-3">
                <span
                  className={
                    step.state === "completed"
                      ? "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-success-container text-light-success"
                      : step.state === "cancelled"
                        ? "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-error-container text-light-error"
                        : step.state === "current"
                          ? "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-electric-blue text-light-on-primary"
                          : "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant"
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p
                    className={
                      step.state === "current"
                        ? "text-label-lg font-semibold text-electric-blue"
                        : "text-label-lg font-semibold text-deep-charcoal"
                    }
                  >
                    {step.label}
                  </p>
                  <p className="text-body-sm text-light-on-surface-variant">
                    {step.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Split: Purchased Items + Price Breakdown / Address */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:col-span-7">
          <h2 className="text-title-lg font-semibold text-deep-charcoal">
            Purchased Items ({totalUnits})
          </h2>
          <ul className="mt-4 divide-y divide-light-surface-container-low">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest">
                  <Image
                    src={item.imageUrl ?? FALLBACK_ORDER_IMAGE}
                    alt={item.productName}
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-label-lg font-semibold text-deep-charcoal">
                    {item.productName}
                  </p>
                  <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                    {[
                      item.variantLabel || null,
                      item.sku ? `SKU ${item.sku}` : null,
                      `Qty ${item.quantity}`,
                      `${formatCents(item.unitPriceCents, order.currency)} each`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="shrink-0 text-label-lg font-semibold text-deep-charcoal tabular-nums">
                  {formatCents(item.lineTotalCents, order.currency)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-4 lg:col-span-5">
          <section className="space-y-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
            <h2 className="text-title-md font-semibold text-deep-charcoal">
              Price Breakdown
            </h2>
            <dl className="space-y-2 text-body-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-light-on-surface-variant">Subtotal</dt>
                <dd className="text-deep-charcoal">
                  {formatCents(order.subtotalCents, order.currency)}
                </dd>
              </div>
              {order.discountCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-light-on-surface-variant">Discount</dt>
                  <dd className="text-light-success">
                    -{formatCents(order.discountCents, order.currency)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-light-on-surface-variant">Shipping</dt>
                <dd
                  className={
                    order.shippingCents === 0
                      ? "text-light-success"
                      : "text-deep-charcoal"
                  }
                >
                  {order.shippingCents === 0
                    ? "Free"
                    : formatCents(order.shippingCents, order.currency)}
                </dd>
              </div>
              {order.taxCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-light-on-surface-variant">Tax</dt>
                  <dd className="text-deep-charcoal">
                    {formatCents(order.taxCents, order.currency)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between border-t border-light-outline-variant pt-2.5 text-title-md font-semibold text-deep-charcoal">
                <dt>Total</dt>
                <dd>{formatCents(order.totalCents, order.currency)}</dd>
              </div>
            </dl>
          </section>

          <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
            {order.shippingAddressSnapshot && (
              <div className="space-y-1 text-body-sm">
                <h2 className="text-title-md font-semibold text-deep-charcoal">
                  Shipping Address
                </h2>
                <p className="font-medium text-deep-charcoal">
                  {order.shippingAddressSnapshot.recipientName}
                </p>
                <p className="text-light-on-surface-variant">
                  {order.shippingAddressSnapshot.line1}
                  {order.shippingAddressSnapshot.line2
                    ? `, ${order.shippingAddressSnapshot.line2}`
                    : ""}
                </p>
                <p className="text-light-on-surface-variant">
                  {order.shippingAddressSnapshot.city}
                  {order.shippingAddressSnapshot.state
                    ? `, ${order.shippingAddressSnapshot.state}`
                    : ""}{" "}
                  {order.shippingAddressSnapshot.postalCode}
                </p>
                <p className="text-light-on-surface-variant">
                  {countryCodeToName(order.shippingAddressSnapshot.countryCode)}
                  {order.shippingAddressSnapshot.phone
                    ? ` · ${order.shippingAddressSnapshot.phone}`
                    : ""}
                </p>
              </div>
            )}

            <div className="space-y-1 border-t border-light-surface-container-low pt-3 text-body-sm">
              <h2 className="text-title-md font-semibold text-deep-charcoal">
                Payment Information
              </h2>
              <p className="font-medium text-deep-charcoal">
                {order.paymentMethodLabel ?? "Simulated payment"}
              </p>
              <p className="text-light-on-surface-variant">
                Status: {getPaymentStatusDisplay(order.paymentStatus)}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
