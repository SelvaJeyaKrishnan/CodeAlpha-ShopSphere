"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Info,
  PackageSearch,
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
} from "@/lib/order-ui";
import { orderService } from "@/services/order.service";
import type { ApiOrder } from "@/types/api";

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId")?.trim() ?? "";

  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!orderId) return;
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
          setError(getApiErrorMessage(err, "Unable to load order confirmation."));
        }
        setLoading(false);
      });

    return () => controller.abort();
  }, [orderId, reloadKey]);

  function handleRetry() {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setReloadKey((k) => k + 1);
  }

  if (!orderId || notFound) {
    return (
      <main className="mx-auto flex max-w-[1440px] items-center justify-center px-4 py-16 md:px-8 lg:px-page-margin lg:py-24">
        <div className="w-full max-w-lg rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-8 text-center sm:p-10">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
            <PackageSearch className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-label-sm font-semibold uppercase tracking-wider text-electric-blue">
            No Order Found
          </p>
          <h1 className="mt-2 text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
            Nothing to confirm yet
          </h1>
          <p className="mt-2 text-body-md text-light-on-surface-variant text-pretty">
            This confirmation page displays details for a newly placed order.
            View your past purchases in Order History or keep browsing.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/account/orders"
              className="inline-flex w-full items-center justify-center rounded-full bg-electric-blue px-6 py-2.5 text-label-lg font-semibold text-light-on-primary hover:opacity-90 sm:w-auto"
            >
              View Order History
            </Link>
            <Link
              href="/shop"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-6 py-2.5 text-label-lg font-semibold text-deep-charcoal hover:border-deep-charcoal sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Browse Products</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 md:px-8">
        <LoadingState label="Loading your order confirmation..." />
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 md:px-8">
        <ErrorState
          title="Unable to load order confirmation"
          message={error ?? "Please sign in to view your order confirmation."}
          onRetry={handleRetry}
        />
      </main>
    );
  }

  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const statusMeta = ORDER_STATUS_BADGES[order.status];

  return (
    <main
      id="top"
      className="mx-auto max-w-4xl space-y-6 px-4 py-6 md:px-8 lg:py-10"
    >
      {/* Honest Payment Notice */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-4 py-3 text-body-sm text-light-on-surface-variant"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue" aria-hidden="true" />
        <p>
          <span className="font-semibold text-deep-charcoal">
            Order Saved to Database:
          </span>{" "}
          Your order has been persisted in Neon PostgreSQL and inventory was updated
          atomically. Payment status is{" "}
          <span className="font-semibold">{order.paymentStatus}</span> (no real
          payment gateway or email delivery is connected).
        </p>
      </div>

      {/* Confirmation Hero Card */}
      <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-6 text-center sm:p-10">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-light-success-container text-light-success">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
          Order placed!
        </h1>

        <p className="mx-auto mt-2 max-w-md text-body-md text-light-on-surface-variant text-pretty">
          Reference{" "}
          <span className="font-semibold text-deep-charcoal tabular-nums">
            #{order.orderNumber}
          </span>{" "}
          is confirmed in your ShopSphere account.
        </p>

        {/* Order Meta Strip */}
        <dl className="mx-auto mt-6 grid max-w-xl grid-cols-1 divide-y divide-light-outline-variant rounded-[8px] border border-light-outline-variant bg-warm-ivory sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-4 py-3">
            <dt className="text-body-sm text-light-on-surface-variant">
              Order Number
            </dt>
            <dd className="mt-0.5 text-label-lg font-semibold text-deep-charcoal tabular-nums">
              #{order.orderNumber}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-body-sm text-light-on-surface-variant">
              Order Date
            </dt>
            <dd className="mt-0.5 text-label-lg font-semibold text-deep-charcoal tabular-nums">
              {formatIsoDate(order.createdAt)}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-body-sm text-light-on-surface-variant">
              Fulfillment Status
            </dt>
            <dd className="mt-0.5">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-label-sm ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
            </dd>
          </div>
        </dl>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href={`/account/orders/${order.id}`}
            className="inline-flex items-center justify-center rounded-full bg-electric-blue px-7 py-3 text-label-lg font-semibold text-light-on-primary hover:opacity-90"
          >
            View Order Details
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-7 py-3 text-label-lg font-semibold text-deep-charcoal hover:border-deep-charcoal"
          >
            Continue Shopping
          </Link>
        </div>
      </section>

      {/* Customer & Payment Summaries */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="space-y-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
          <h2 className="text-title-md font-semibold text-deep-charcoal">
            Shipping Summary
          </h2>
          {order.shippingAddressSnapshot ? (
            <div className="space-y-0.5 text-body-sm text-light-on-surface-variant">
              <p className="font-medium text-deep-charcoal">
                {order.shippingAddressSnapshot.recipientName}
              </p>
              <p>
                {order.shippingAddressSnapshot.line1}
                {order.shippingAddressSnapshot.line2
                  ? `, ${order.shippingAddressSnapshot.line2}`
                  : ""}
              </p>
              <p>
                {order.shippingAddressSnapshot.city}
                {order.shippingAddressSnapshot.state
                  ? `, ${order.shippingAddressSnapshot.state}`
                  : ""}{" "}
                {order.shippingAddressSnapshot.postalCode}
              </p>
              <p>{countryCodeToName(order.shippingAddressSnapshot.countryCode)}</p>
              {order.shippingAddressSnapshot.phone && (
                <p className="pt-1">{order.shippingAddressSnapshot.phone}</p>
              )}
              <p className="pt-1 text-deep-charcoal">
                {order.deliveryMethod === "express"
                  ? "Express Delivery"
                  : "Standard Delivery"}
              </p>
            </div>
          ) : (
            <p className="text-body-sm text-light-on-surface-variant">
              Address snapshot unavailable.
            </p>
          )}
        </section>

        <section className="space-y-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
          <h2 className="text-title-md font-semibold text-deep-charcoal">
            Payment &amp; Totals Summary
          </h2>
          <div className="space-y-0.5 text-body-sm">
            <p className="font-medium text-deep-charcoal">
              {order.paymentMethodLabel ?? "Simulated payment"}
            </p>
            <p className="text-light-on-surface-variant">
              Status: {getPaymentStatusDisplay(order.paymentStatus)}
            </p>
          </div>
          <dl className="space-y-1.5 border-t border-light-surface-container-low pt-3 text-body-sm tabular-nums">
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
            <div className="flex justify-between border-t border-light-outline-variant pt-2 text-title-md font-semibold text-deep-charcoal">
              <dt>Total</dt>
              <dd>{formatCents(order.totalCents, order.currency)}</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Ordered Items List */}
      <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
        <h2 className="text-title-md font-semibold text-deep-charcoal">
          Ordered Items ({totalUnits})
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
                    item.variantLabel,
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
    </main>
  );
}

export function ConfirmationClient() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-12 md:px-8">
          <LoadingState label="Loading your order confirmation..." />
        </main>
      }
    >
      <ConfirmationContent />
    </Suspense>
  );
}
