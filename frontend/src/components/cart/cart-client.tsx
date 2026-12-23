"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  DEMO_COUPONS,
  DEMO_FLAT_SHIPPING,
  FREE_SHIPPING_THRESHOLD,
  useStorefront,
  type CartLineItem,
} from "@/components/storefront";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";

type DemoCouponCode = keyof typeof DEMO_COUPONS;

function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function CartItemCard({
  item,
  onUpdateQty,
  onRemove,
  onSaveForLater,
  isSaved,
  isBusy,
}: {
  item: CartLineItem;
  onUpdateQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  onSaveForLater: (item: CartLineItem) => void;
  isSaved: boolean;
  isBusy: boolean;
}) {
  const lineSubtotal = item.lineSubtotal;
  const lineOriginal =
    item.originalPrice !== undefined
      ? item.originalPrice * item.quantity
      : undefined;
  const atMax = item.maxStock <= 0 || item.quantity >= item.maxStock;
  const isOutOfStock = !item.isAvailable || item.stockWarning === "out_of_stock";
  const exceedsStock = item.stockWarning === "exceeds_stock";

  return (
    <article className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4 sm:p-5">
      <div className="flex gap-4 sm:gap-5">
        {/* Product Thumbnail */}
        <Link
          href={`/product/${item.slug}`}
          className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest sm:h-28 sm:w-28"
        >
          <Image
            src={item.imageUrl}
            alt={item.imageAlt}
            fill
            sizes="112px"
            className="object-contain p-2 transition-transform duration-150 ease-out hover:scale-105"
          />
        </Link>

        {/* Details & Desktop Right Column */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-label-sm font-semibold uppercase tracking-wider text-light-on-surface-variant">
              ShopSphere {item.category}
            </p>
            <h2 className="text-title-md font-semibold text-deep-charcoal sm:text-title-lg">
              <Link
                href={`/product/${item.slug}`}
                className="transition-colors hover:text-electric-blue"
              >
                {item.name}
              </Link>
            </h2>

            {(item.selectedColor || item.selectedSize) && (
              <p className="text-body-sm text-light-on-surface-variant">
                {item.selectedColor && <span>Finish: {item.selectedColor}</span>}
                {item.selectedColor && item.selectedSize && (
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                )}
                {item.selectedSize && <span>Size: {item.selectedSize}</span>}
              </p>
            )}

            <p className="text-body-sm text-light-on-surface-variant tabular-nums">
              {formatCurrency(item.unitPrice)} each
              {isOutOfStock ? (
                <span className="ml-2 font-medium text-light-error">
                  Currently unavailable
                </span>
              ) : exceedsStock ? (
                <span className="ml-2 font-medium text-light-error">
                  Exceeds stock ({item.maxStock} available)
                </span>
              ) : atMax ? (
                <span className="ml-2 font-medium text-light-error">
                  Max stock ({item.maxStock})
                </span>
              ) : item.stockWarning === "low_stock" || item.maxStock <= 5 ? (
                <span className="ml-2 font-medium text-light-success">
                  Only {item.maxStock} left
                </span>
              ) : null}
            </p>

            {/* Desktop secondary actions */}
            <div className="hidden items-center gap-4 pt-2 sm:flex">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSaveForLater(item)}
                className="inline-flex items-center gap-1.5 text-label-md font-medium text-light-on-surface-variant transition-colors hover:text-deep-charcoal disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Bookmark
                  className={isSaved ? "h-4 w-4 fill-deep-charcoal text-deep-charcoal" : "h-4 w-4"}
                  aria-hidden="true"
                />
                <span>{isSaved ? "Saved in wishlist" : "Save for later"}</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onRemove(item.key)}
                aria-label={`Remove ${item.name} from bag`}
                className="inline-flex items-center gap-1.5 text-label-md font-medium text-light-error transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>

          {/* Line Subtotal & Desktop Quantity Stepper */}
          <div className="flex flex-col items-start justify-between gap-2 sm:items-end">
            <div className="flex items-baseline gap-2 tabular-nums sm:flex-col sm:items-end sm:gap-0.5">
              <span className="text-title-md font-semibold text-deep-charcoal sm:text-title-lg">
                {formatCurrency(lineSubtotal)}
              </span>
              {lineOriginal !== undefined && (
                <span className="text-body-sm text-light-on-surface-variant line-through">
                  {formatCurrency(lineOriginal)}
                </span>
              )}
            </div>

            <div className="hidden h-9 items-center rounded-[8px] border border-light-outline-variant bg-light-surface-container-low sm:inline-flex">
              <button
                type="button"
                onClick={() => onUpdateQty(item.key, item.quantity - 1)}
                disabled={isBusy || item.quantity <= 1}
                aria-label={`Decrease quantity for ${item.name}`}
                className="inline-flex h-full w-9 items-center justify-center text-deep-charcoal transition-colors hover:bg-light-surface-container disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span
                aria-live="polite"
                className="w-9 text-center text-label-md font-semibold text-deep-charcoal tabular-nums"
              >
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(item.key, item.quantity + 1)}
                disabled={isBusy || atMax || isOutOfStock}
                aria-label={`Increase quantity for ${item.name}`}
                className="inline-flex h-full w-9 items-center justify-center text-deep-charcoal transition-colors hover:bg-light-surface-container disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Action Bar inside Card */}
      <div className="mt-4 flex items-center justify-between border-t border-light-surface-container-low pt-3 sm:hidden">
        <div className="inline-flex h-9 items-center rounded-[8px] border border-light-outline-variant bg-light-surface-container-low">
          <button
            type="button"
            onClick={() => onUpdateQty(item.key, item.quantity - 1)}
            disabled={isBusy || item.quantity <= 1}
            aria-label={`Decrease quantity for ${item.name}`}
            className="inline-flex h-full w-9 items-center justify-center text-deep-charcoal disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="w-8 text-center text-label-md font-semibold text-deep-charcoal tabular-nums"
          >
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQty(item.key, item.quantity + 1)}
            disabled={isBusy || atMax || isOutOfStock}
            aria-label={`Increase quantity for ${item.name}`}
            className="inline-flex h-full w-9 items-center justify-center text-deep-charcoal disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => onRemove(item.key)}
          aria-label={`Remove ${item.name} from bag`}
          className="inline-flex items-center gap-1.5 text-label-md font-medium text-light-error disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Remove</span>
        </button>
      </div>
    </article>
  );
}

export function CartClient() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    hasAvailabilityIssues,
    cartLoading,
    cartError,
    isMutatingCart,
    pendingCartKeys,
    appliedCoupon,
    setAppliedCoupon,
    updateCartItemQuantity,
    removeCartItem,
    clearCart,
    retryCart,
    toggleWishlist,
    isWishlisted,
  } = useStorefront();

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  const discountAmount = appliedCoupon
    ? Number(((cartSubtotal * DEMO_COUPONS[appliedCoupon].percent) / 100).toFixed(2))
    : 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const qualifiesForFreeShipping = discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
  const estimatedShipping =
    cartItems.length === 0 ? 0 : qualifiesForFreeShipping ? 0 : DEMO_FLAT_SHIPPING;
  const estimatedTotal = Number((discountedSubtotal + estimatedShipping).toFixed(2));

  function handleApplyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = couponInput.trim().toUpperCase();

    if (!normalized) {
      setCouponError("Please enter a promo code (demo: SAVE10 or WELCOME15).");
      return;
    }

    if (normalized in DEMO_COUPONS) {
      setAppliedCoupon(normalized as DemoCouponCode);
      setCouponError(null);
      setCouponInput("");
      return;
    }

    setCouponError(
      `Code "${normalized}" is not valid. Demo preview supports SAVE10 or WELCOME15.`,
    );
  }

  async function handleSaveForLater(item: CartLineItem) {
    if (!isWishlisted(item.productId)) {
      const saved = await toggleWishlist(item.productId, item.name);
      if (!saved) return;
    }
    await removeCartItem(item.key);
  }

  if (authLoading || (isAuthenticated && cartLoading)) {
    return (
      <main
        id="top"
        className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 md:px-8 lg:px-page-margin lg:py-8"
      >
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link href="/" className="hover:text-deep-charcoal">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-deep-charcoal">Shopping Cart</span>
        </nav>
        <LoadingState label="Loading your shopping bag..." />
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main
        id="top"
        className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 md:px-8 lg:px-page-margin lg:py-8"
      >
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link href="/" className="hover:text-deep-charcoal">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-deep-charcoal">Shopping Cart</span>
        </nav>

        <div className="flex flex-col items-center justify-center rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-6 py-16 text-center sm:py-20">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-light-primary-container/60 text-electric-blue">
            <ShoppingBag className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
            Sign in to use your shopping bag
          </h1>
          <p className="mt-2 max-w-md text-body-md text-light-on-surface-variant text-pretty">
            Your shopping bag is stored securely in your ShopSphere account so
            items and live stock stay synced across sessions. Guest bags are not
            saved to the database.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/auth/sign-in?returnTo=/cart"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-electric-blue px-7 py-3 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2"
            >
              <span>Sign In</span>
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-7 py-3 text-label-lg font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
            >
              <span>Browse Products</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (cartError) {
    return (
      <main
        id="top"
        className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 md:px-8 lg:px-page-margin lg:py-8"
      >
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link href="/" className="hover:text-deep-charcoal">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-deep-charcoal">Shopping Cart</span>
        </nav>
        <ErrorState
          title="Unable to load your shopping bag"
          message={cartError}
          onRetry={retryCart}
        />
      </main>
    );
  }

  if (cartItems.length === 0) {
    return (
      <main
        id="top"
        className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 md:px-8 lg:px-page-margin lg:py-8"
      >
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link href="/" className="hover:text-deep-charcoal">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-deep-charcoal">Shopping Cart</span>
        </nav>

        <div className="flex flex-col items-center justify-center rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-6 py-16 text-center sm:py-20">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
            <ShoppingBag className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
            Your shopping bag is empty
          </h1>
          <p className="mt-2 max-w-md text-body-md text-light-on-surface-variant text-pretty">
            Looks like you haven&apos;t added anything yet. Explore our curated
            electronics, fashion, home essentials, and accessories.
          </p>
          <Link
            href="/shop"
            className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-electric-blue px-7 py-3 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2"
          >
            <span>Browse Products</span>
            <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      id="top"
      className="mx-auto max-w-[1440px] space-y-6 px-4 py-5 md:px-8 lg:space-y-8 lg:px-page-margin lg:py-8"
    >
      {/* Breadcrumb + Heading */}
      <div className="space-y-2 border-b border-light-outline-variant pb-5">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link href="/" className="hover:text-deep-charcoal">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-deep-charcoal">Shopping Cart</span>
        </nav>

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
              Shopping Cart
            </h1>
            <span
              aria-live="polite"
              className="text-body-md text-light-on-surface-variant tabular-nums"
            >
              ({cartCount} {cartCount === 1 ? "item" : "items"})
            </span>
          </div>

          <button
            type="button"
            disabled={isMutatingCart}
            onClick={() => {
              setAppliedCoupon(null);
              setCouponError(null);
              void clearCart();
            }}
            className="text-label-md font-medium text-electric-blue transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear Bag
          </button>
        </div>
      </div>

      {hasAvailabilityIssues && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-light-error"
            aria-hidden="true"
          />
          <p>
            One or more items in your bag are out of stock or exceed current
            availability. Please adjust quantities or remove unavailable items.
          </p>
        </div>
      )}

      {/* Main Split: Line Items + Order Summary */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left: Cart Items */}
        <section
          aria-label="Shopping cart items"
          className="space-y-4 lg:col-span-8"
        >
          {cartItems.map((item) => (
            <CartItemCard
              key={item.key}
              item={item}
              onUpdateQty={(key, qty) => void updateCartItemQuantity(key, qty)}
              onRemove={(key) => void removeCartItem(key)}
              onSaveForLater={(target) => void handleSaveForLater(target)}
              isSaved={isWishlisted(item.productId)}
              isBusy={pendingCartKeys.includes(item.key)}
            />
          ))}

          <div className="pt-2">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-label-lg font-semibold text-electric-blue transition-opacity hover:opacity-80"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Continue Shopping</span>
            </Link>
          </div>
        </section>

        {/* Right: Order Summary Panel */}
        <aside
          aria-label="Order Summary"
          className="space-y-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-4"
        >
          <h2 className="text-title-lg font-semibold text-deep-charcoal">
            Order Summary
          </h2>

          {/* Demo Coupon Form */}
          <div className="space-y-2">
            <label
              htmlFor="coupon-input"
              className="flex items-center gap-1.5 text-label-md font-medium text-light-on-surface-variant"
            >
              <Tag className="h-3.5 w-3.5 text-electric-blue" aria-hidden="true" />
              <span>Promo / Coupon Code (Demo)</span>
            </label>
            <form onSubmit={handleApplyCoupon} noValidate className="flex gap-2">
              <input
                id="coupon-input"
                type="text"
                value={couponInput}
                onChange={(event) => {
                  setCouponInput(event.target.value);
                  if (couponError) setCouponError(null);
                }}
                aria-invalid={couponError ? "true" : undefined}
                aria-describedby={couponError ? "coupon-error" : undefined}
                placeholder="Try SAVE10"
                className="min-w-0 flex-1 rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-body-sm text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
              />
              <button
                type="submit"
                className="shrink-0 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
              >
                Apply
              </button>
            </form>

            {couponError && (
              <p id="coupon-error" role="alert" className="text-body-sm text-light-error">
                {couponError}
              </p>
            )}

            {appliedCoupon && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-[8px] bg-light-success-container px-3 py-2 text-label-sm text-light-on-success-container"
              >
                <span>
                  {appliedCoupon} applied ({DEMO_COUPONS[appliedCoupon].label})
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedCoupon(null)}
                  aria-label={`Remove coupon ${appliedCoupon}`}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-light-on-success-container/10"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Totals */}
          <dl className="space-y-3 border-t border-light-outline-variant pt-4 text-body-md tabular-nums">
            <div className="flex items-center justify-between">
              <dt className="text-light-on-surface-variant">Subtotal</dt>
              <dd className="font-medium text-deep-charcoal">
                {formatCurrency(cartSubtotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-light-on-surface-variant">Promo Discount</dt>
              <dd
                className={
                  discountAmount > 0
                    ? "font-medium text-light-success"
                    : "font-medium text-light-on-surface-variant"
                }
              >
                -{formatCurrency(discountAmount)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-light-on-surface-variant">
                Estimated Shipping{" "}
                <span className="text-body-sm">(demo)</span>
              </dt>
              <dd
                className={
                  estimatedShipping === 0
                    ? "font-medium text-light-success"
                    : "font-medium text-deep-charcoal"
                }
              >
                {estimatedShipping === 0 ? "Free" : formatCurrency(estimatedShipping)}
              </dd>
            </div>
            {!qualifiesForFreeShipping && (
              <p className="text-body-sm text-light-on-surface-variant">
                Add{" "}
                <span className="font-medium text-deep-charcoal">
                  {formatCurrency(FREE_SHIPPING_THRESHOLD - discountedSubtotal)}
                </span>{" "}
                more for estimated free shipping.
              </p>
            )}
            <div className="flex items-baseline justify-between border-t border-light-outline-variant pt-4">
              <dt className="text-title-md font-semibold text-deep-charcoal">
                Estimated Total
              </dt>
              <dd className="text-headline-md font-semibold text-deep-charcoal">
                {formatCurrency(estimatedTotal)}
              </dd>
            </div>
          </dl>

          {/* Proceed to Checkout */}
          <div className="space-y-3 pt-1">
            <Link
              href="/checkout"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>

            <p className="flex items-center justify-center gap-1.5 text-body-sm text-light-on-surface-variant">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo checkout preview · No real payment processed</span>
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
