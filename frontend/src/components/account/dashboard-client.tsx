"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, ShoppingBag, Trash2, User } from "lucide-react";
import { useAuth } from "@/components/auth";
import { useStorefront } from "@/components/storefront";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  FALLBACK_ORDER_IMAGE,
  ORDER_STATUS_BADGES,
  countryCodeToName,
  formatCents,
  formatIsoDate,
} from "@/lib/order-ui";
import { addressService } from "@/services/address.service";
import { orderService } from "@/services/order.service";
import type { ApiAddress, ApiOrder } from "@/types/api";

interface ScopedOrdersState {
  userId: string;
  items: ApiOrder[];
  totalItems: number;
  loaded: boolean;
  error: string | null;
}

interface ScopedAddressesState {
  userId: string;
  items: ApiAddress[];
  loaded: boolean;
  error: string | null;
}

export function DashboardClient() {
  const { user, isAuthenticated } = useAuth();
  const activeUserId = isAuthenticated && user ? user.id : null;

  const {
    cartCount,
    wishlistItems,
    wishlistIds,
    wishlistLoading,
    wishlistError,
    pendingWishlistIds,
    retryWishlist,
    addToCart,
    removeWishlistItem,
  } = useStorefront();

  const [ordersState, setOrdersState] = useState<ScopedOrdersState | null>(null);
  const [addressesState, setAddressesState] = useState<ScopedAddressesState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!activeUserId) return;
    const controller = new AbortController();
    const requestUserId = activeUserId;

    orderService
      .listOrders({ page: 1, pageSize: 5 }, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setOrdersState({
          userId: requestUserId,
          items: res.items,
          totalItems: res.pagination.totalItems,
          loaded: true,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setOrdersState({
          userId: requestUserId,
          items: [],
          totalItems: 0,
          loaded: true,
          error: getApiErrorMessage(err, "Unable to load recent orders."),
        });
      });

    addressService
      .listAddresses(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setAddressesState({
          userId: requestUserId,
          items: res.items,
          loaded: true,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setAddressesState({
          userId: requestUserId,
          items: [],
          loaded: true,
          error: getApiErrorMessage(err, "Unable to load saved addresses."),
        });
      });

    return () => controller.abort();
  }, [activeUserId, reloadKey]);

  const ordersLoaded =
    activeUserId !== null &&
    ordersState?.userId === activeUserId &&
    ordersState.loaded;
  const orders =
    activeUserId && ordersState?.userId === activeUserId ? ordersState.items : [];
  const totalOrders =
    activeUserId && ordersState?.userId === activeUserId
      ? ordersState.totalItems
      : 0;
  const ordersError =
    activeUserId && ordersState?.userId === activeUserId
      ? ordersState.error
      : null;

  const addressesLoaded =
    activeUserId !== null &&
    addressesState?.userId === activeUserId &&
    addressesState.loaded;
  const addresses =
    activeUserId && addressesState?.userId === activeUserId
      ? addressesState.items
      : [];
  const addressesError =
    activeUserId && addressesState?.userId === activeUserId
      ? addressesState.error
      : null;

  const firstName =
    user?.fullName.trim().split(/\s+/)[0] ?? user?.fullName ?? "Customer";
  const memberSince = user?.createdAt ? formatIsoDate(user.createdAt) : "—";
  const recentOrders = orders.slice(0, 3);
  const activeCount = orders.filter(
    (order) =>
      order.status === "pending" ||
      order.status === "confirmed" ||
      order.status === "processing" ||
      order.status === "shipped",
  ).length;
  const defaultAddress =
    addresses.find((address) => address.isDefault) ?? addresses[0] ?? null;
  const displayedWishlist = wishlistItems.slice(0, 6);

  function handleRetryDashboard() {
    setOrdersState(null);
    setAddressesState(null);
    setReloadKey((k) => k + 1);
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
      >
        <Link href="/" className="hover:text-deep-charcoal">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-deep-charcoal">My Account</span>
      </nav>

      {/* Welcome Card */}
      <section className="flex flex-col gap-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h1 className="text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
            Welcome back, {firstName}
          </h1>
          <p className="text-body-sm text-light-on-surface-variant lg:text-body-md">
            Member since {memberSince}
            {user?.email ? ` · ${user.email}` : ""}
          </p>
        </div>

        <Link
          href="/account/profile"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-5 py-2.5 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
        >
          <User className="h-4 w-4" aria-hidden="true" />
          <span>View Profile</span>
        </Link>
      </section>

      {/* 4 KPI Summary Cards (Live) */}
      <section
        aria-label="Account summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Link
          href="/account/orders"
          className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 transition-colors hover:border-deep-charcoal"
        >
          <p className="text-label-md font-medium text-light-on-surface-variant">
            Total Orders
          </p>
          <p className="mt-2 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
            {ordersLoaded ? totalOrders : "—"}
          </p>
          <p className="mt-1 text-body-sm font-medium text-light-success tabular-nums">
            {ordersLoaded
              ? `${activeCount} active in recent`
              : "Loading orders..."}
          </p>
        </Link>

        <Link
          href="/cart"
          className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 transition-colors hover:border-deep-charcoal"
        >
          <p className="text-label-md font-medium text-light-on-surface-variant">
            Shopping Bag
          </p>
          <p className="mt-2 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
            {cartCount}
          </p>
          <p className="mt-1 text-body-sm text-light-on-surface-variant">
            Synced with database
          </p>
        </Link>

        <a
          href="#wishlist"
          className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 transition-colors hover:border-deep-charcoal"
        >
          <p className="text-label-md font-medium text-light-on-surface-variant">
            Wishlist Items
          </p>
          <p className="mt-2 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
            {wishlistIds.length}
          </p>
          <p className="mt-1 text-body-sm text-light-on-surface-variant">
            Saved from storefront
          </p>
        </a>

        <Link
          href="/account/addresses"
          className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 transition-colors hover:border-deep-charcoal"
        >
          <p className="text-label-md font-medium text-light-on-surface-variant">
            Saved Addresses
          </p>
          <p className="mt-2 text-headline-lg font-semibold text-deep-charcoal tabular-nums">
            {addressesLoaded ? addresses.length : "—"}
          </p>
          <p className="mt-1 truncate text-body-sm text-light-on-surface-variant">
            {!addressesLoaded
              ? "Loading addresses..."
              : defaultAddress
                ? `Default: ${defaultAddress.label ?? defaultAddress.recipientName}`
                : "No default set"}
          </p>
        </Link>
      </section>

      {/* Recent Orders */}
      <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4 border-b border-light-outline-variant pb-4">
          <h2 className="text-title-lg font-semibold text-deep-charcoal">
            Recent Orders
          </h2>
          <Link
            href="/account/orders"
            className="text-label-md font-semibold text-electric-blue hover:underline"
          >
            View all orders
          </Link>
        </div>

        {!ordersLoaded ? (
          <LoadingState label="Loading recent orders..." className="mt-4 py-8" />
        ) : ordersError ? (
          <ErrorState
            title="Unable to load recent orders"
            message={ordersError}
            onRetry={handleRetryDashboard}
            className="mt-4 py-8"
          />
        ) : recentOrders.length === 0 ? (
          <div className="mt-4 rounded-[8px] border border-dashed border-light-outline-variant bg-warm-ivory p-6 text-center">
            <p className="text-body-sm text-light-on-surface-variant">
              You haven&apos;t placed any orders yet.
            </p>
            <Link
              href="/shop"
              className="mt-3 inline-flex items-center gap-1.5 text-label-md font-semibold text-electric-blue hover:underline"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Start Shopping</span>
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-light-surface-container-low">
            {recentOrders.map((order) => {
              const firstItem = order.items[0];
              const itemCount = order.items.reduce(
                (sum, item) => sum + item.quantity,
                0,
              );
              const meta = ORDER_STATUS_BADGES[order.status];
              return (
                <li
                  key={order.id}
                  className="flex flex-col gap-3 py-4 first:pt-4 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3.5">
                    {firstItem && (
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest">
                        <Image
                          src={firstItem.imageUrl ?? FALLBACK_ORDER_IMAGE}
                          alt={firstItem.productName}
                          fill
                          sizes="56px"
                          className="object-contain p-1.5"
                        />
                      </div>
                    )}
                    <div>
                      <p className="text-title-md font-semibold text-deep-charcoal tabular-nums">
                        Order #{order.orderNumber}
                      </p>
                      <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                        {formatIsoDate(order.createdAt)} · {itemCount}{" "}
                        {itemCount === 1 ? "item" : "items"} ·{" "}
                        {formatCents(order.totalCents, order.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-label-sm ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="inline-flex items-center justify-center rounded-full border border-light-outline-variant px-4 py-1.5 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
                    >
                      View
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Bottom 2-Column Split: Wishlist Summary + Default Address */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Wishlist Summary */}
        <section
          id="wishlist"
          className="scroll-mt-24 space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-title-lg font-semibold text-deep-charcoal">
              Wishlist Summary
            </h2>
            <Link
              href="/shop"
              className="text-label-md font-semibold text-electric-blue hover:underline"
            >
              Browse Shop
            </Link>
          </div>

          {wishlistLoading ? (
            <LoadingState label="Loading your wishlist..." className="py-8" />
          ) : wishlistError ? (
            <ErrorState
              title="Unable to load wishlist"
              message={wishlistError}
              onRetry={retryWishlist}
              className="py-8"
            />
          ) : displayedWishlist.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-light-outline-variant bg-warm-ivory p-6 text-center">
              <p className="text-body-sm text-light-on-surface-variant">
                No items saved in your wishlist yet. Tap the heart icon on any
                product to save it here.
              </p>
              <Link
                href="/shop"
                className="mt-3 inline-flex items-center gap-1.5 text-label-md font-semibold text-electric-blue hover:underline"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Explore Catalogue</span>
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {displayedWishlist.map((item) => {
                const product = item.product;
                const isPending = pendingWishlistIds.includes(item.productId);
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-[8px] border border-light-outline-variant p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest">
                        <Image
                          src={product.imageUrl ?? FALLBACK_ORDER_IMAGE}
                          alt={product.name}
                          fill
                          sizes="48px"
                          className="object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/product/${product.slug}`}
                          className="block truncate text-label-lg font-semibold text-deep-charcoal hover:text-electric-blue"
                        >
                          {product.name}
                        </Link>
                        <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                          {formatCents(product.priceCents)}
                          {!product.isActive && (
                            <span className="ml-2 text-light-error">
                              Unavailable
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!product.isActive || !product.inStock}
                        onClick={() =>
                          void addToCart({
                            productId: product.id,
                            slug: product.slug,
                            name: product.name,
                            category: product.category.name,
                            imageUrl: product.imageUrl ?? FALLBACK_ORDER_IMAGE,
                            imageAlt: product.name,
                            unitPrice: product.priceCents / 100,
                            originalPrice:
                              product.compareAtPriceCents !== null
                                ? product.compareAtPriceCents / 100
                                : undefined,
                            quantity: 1,
                            maxStock: product.stockQuantity,
                          })
                        }
                        className="rounded-full bg-electric-blue px-3.5 py-1.5 text-label-sm font-semibold text-light-on-primary transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {!product.isActive
                          ? "Unavailable"
                          : product.inStock
                            ? "Add to Bag"
                            : "Out of Stock"}
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          void removeWishlistItem(item.productId, product.name)
                        }
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-light-outline-variant text-light-on-surface-variant transition-colors hover:border-light-error hover:text-light-error disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Default Address + Settings Shortcut */}
        <section className="flex flex-col justify-between gap-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-title-lg font-semibold text-deep-charcoal">
                Default Address
              </h2>
              <Link
                href="/account/addresses"
                className="text-label-md font-semibold text-electric-blue hover:underline"
              >
                Manage all
              </Link>
            </div>

            {!addressesLoaded ? (
              <LoadingState label="Loading address..." className="py-6" />
            ) : addressesError ? (
              <ErrorState
                title="Unable to load address"
                message={addressesError}
                onRetry={handleRetryDashboard}
                className="py-6"
              />
            ) : defaultAddress ? (
              <div className="space-y-1 rounded-[8px] border border-light-outline-variant bg-warm-ivory p-4 text-body-sm">
                <div className="flex items-center gap-2">
                  <span className="text-title-md font-semibold text-deep-charcoal">
                    {defaultAddress.recipientName}
                  </span>
                  {defaultAddress.isDefault && (
                    <span className="rounded-full bg-light-primary-container px-2 py-0.5 text-label-sm text-electric-blue">
                      Default
                    </span>
                  )}
                </div>
                <p className="text-light-on-surface-variant">
                  {defaultAddress.line1}
                  {defaultAddress.line2 ? `, ${defaultAddress.line2}` : ""},{" "}
                  {defaultAddress.city}
                  {defaultAddress.state ? `, ${defaultAddress.state}` : ""}{" "}
                  {defaultAddress.postalCode},{" "}
                  {countryCodeToName(defaultAddress.countryCode)}
                </p>
                {defaultAddress.phone && (
                  <p className="text-light-on-surface-variant">
                    {defaultAddress.phone}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-[8px] border border-dashed border-light-outline-variant bg-warm-ivory p-4 text-body-sm text-light-on-surface-variant">
                No default address saved. Add one in{" "}
                <Link
                  href="/account/addresses"
                  className="font-semibold text-electric-blue hover:underline"
                >
                  Saved Addresses
                </Link>
                .
              </div>
            )}
          </div>

          <Link
            href="/account/settings"
            className="flex items-center justify-between rounded-[8px] border border-light-outline-variant px-4 py-3 text-label-lg font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
          >
            <span>Account &amp; Security Settings</span>
            <ChevronRight className="h-4 w-4 text-light-on-surface-variant" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}
