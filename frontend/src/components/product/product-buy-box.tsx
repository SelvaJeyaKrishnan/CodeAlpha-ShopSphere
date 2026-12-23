"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Heart,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";
import { useStorefront } from "@/components/storefront";
import type { ProductDetail } from "@/data/product-details";

interface ProductBuyBoxProps {
  product: ProductDetail;
}

export function ProductBuyBox({ product }: ProductBuyBoxProps) {
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    pendingCartKeys,
    pendingWishlistIds,
  } = useStorefront();

  const [selectedColor, setSelectedColor] = useState<string>(
    product.colors[0] ?? "Standard",
  );
  const [selectedSize, setSelectedSize] = useState<string | undefined>(
    product.sizes?.[0],
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [justAdded, setJustAdded] = useState(false);
  const [buyNowNotice, setBuyNowNotice] = useState(false);

  const isInStock = product.inStock && product.stockCount > 0;
  const maxQty = Math.max(1, product.stockCount);
  const saved = isWishlisted(product.id);
  const wishlistPending = pendingWishlistIds.includes(product.id);
  const addPending = pendingCartKeys.some((key) =>
    key.startsWith(`add::${product.id}::`),
  );
  const savings =
    product.originalPrice !== undefined
      ? product.originalPrice - product.price
      : 0;

  function handleDecrease() {
    setQuantity((prev) => Math.max(1, prev - 1));
  }

  function handleIncrease() {
    setQuantity((prev) => Math.min(maxQty, prev + 1));
  }

  async function handleAddToBag() {
    if (!isInStock || addPending) return;
    const ok = await addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.fullTitle,
      category: product.category,
      imageUrl: product.imageUrl,
      imageAlt: product.imageAlt,
      unitPrice: product.price,
      originalPrice: product.originalPrice,
      quantity,
      selectedColor: product.colors.length > 0 ? selectedColor : undefined,
      selectedSize: product.sizes && product.sizes.length > 0 ? selectedSize : undefined,
      maxStock: product.stockCount,
    });
    if (ok) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1200);
    }
  }

  function handleBuyNow() {
    if (!isInStock) return;
    setBuyNowNotice(true);
  }

  return (
    <div className="space-y-6 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8">
      {/* Brand + Stock + Title + Rating */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-label-md font-semibold uppercase tracking-wider text-electric-blue">
            {product.brandLabel}
          </span>
          <span
            className={
              isInStock
                ? "inline-flex items-center rounded-full bg-light-success-container px-2.5 py-0.5 text-label-sm text-light-on-success-container"
                : "inline-flex items-center rounded-full bg-light-error-container px-2.5 py-0.5 text-label-sm text-light-on-error-container"
            }
          >
            {isInStock
              ? product.stockCount <= 5
                ? `Only ${product.stockCount} left`
                : "In Stock"
              : "Out of Stock"}
          </span>
        </div>

        <h1 className="text-headline-md font-semibold text-deep-charcoal text-balance lg:text-headline-lg">
          {product.fullTitle}
        </h1>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <div
            className="flex items-center gap-0.5"
            aria-label={`Rated ${product.rating} out of 5 stars`}
          >
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star
                key={idx}
                className={
                  idx < Math.round(product.rating)
                    ? "h-4 w-4 fill-champagne-gold text-champagne-gold"
                    : "h-4 w-4 text-light-outline-variant"
                }
                aria-hidden="true"
              />
            ))}
          </div>
          <a
            href="#reviews"
            className="text-body-sm text-light-on-surface-variant tabular-nums hover:text-deep-charcoal hover:underline lg:text-body-md"
          >
            {product.rating.toFixed(1)} ({product.reviewCountLabel})
          </a>
          <span className="text-light-outline-variant" aria-hidden="true">
            ·
          </span>
          <span className="text-body-sm text-light-on-surface-variant tabular-nums">
            SKU {product.sku}
          </span>
        </div>
      </div>

      {/* Pricing */}
      <div className="flex flex-wrap items-baseline gap-3 border-y border-light-outline-variant py-4 tabular-nums">
        <span className="text-headline-lg font-semibold text-deep-charcoal">
          ${product.price.toFixed(2)}
        </span>
        {product.originalPrice !== undefined && (
          <span className="text-body-lg text-light-on-surface-variant line-through">
            ${product.originalPrice.toFixed(2)}
          </span>
        )}
        {product.discountPercent !== undefined && product.discountPercent > 0 && (
          <span className="inline-flex items-center rounded-full bg-light-error-container px-2.5 py-0.5 text-label-sm text-light-on-error-container">
            {product.discountPercent}% OFF
          </span>
        )}
        {savings > 0 && (
          <span className="text-label-md font-medium text-light-success">
            Save ${savings.toLocaleString()}
          </span>
        )}
      </div>

      {/* Description */}
      <p className="text-body-md text-light-on-surface-variant text-pretty">
        {product.longDescription}
      </p>

      {/* Color / Finish Selector */}
      {product.colors.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-label-lg font-semibold text-deep-charcoal">
            Finish:{" "}
            <span className="font-normal text-light-on-surface-variant">
              {selectedColor}
            </span>
          </p>
          <div
            role="group"
            aria-label="Select finish or color"
            className="flex flex-wrap items-center gap-2"
          >
            {product.colors.map((color) => {
              const active = color === selectedColor;
              return (
                <button
                  key={color}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedColor(color)}
                  className={
                    active
                      ? "rounded-[8px] border-2 border-electric-blue bg-light-primary-container/60 px-3.5 py-1.5 text-label-md font-semibold text-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
                      : "rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-1.5 text-label-md font-medium text-deep-charcoal transition-colors duration-150 ease-out hover:border-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
                  }
                >
                  {color}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Size Selector */}
      {product.sizes && product.sizes.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-label-lg font-semibold text-deep-charcoal">
            {product.sizeLabel ?? "Size"}:{" "}
            <span className="font-normal text-light-on-surface-variant">
              {selectedSize}
            </span>
          </p>
          <div
            role="group"
            aria-label={`Select ${product.sizeLabel ?? "size"}`}
            className="flex flex-wrap items-center gap-2"
          >
            {product.sizes.map((size) => {
              const active = size === selectedSize;
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedSize(size)}
                  className={
                    active
                      ? "rounded-[8px] border-2 border-electric-blue bg-light-primary-container/60 px-3.5 py-1.5 text-label-md font-semibold text-deep-charcoal tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
                      : "rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-1.5 text-label-md font-medium text-deep-charcoal tabular-nums transition-colors duration-150 ease-out hover:border-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
                  }
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity & Purchase Actions */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center gap-3">
          {/* Quantity Stepper */}
          <div className="inline-flex h-11 items-center rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest">
            <button
              type="button"
              onClick={handleDecrease}
              disabled={!isInStock || quantity <= 1}
              aria-label="Decrease quantity"
              className="inline-flex h-full w-10 items-center justify-center text-deep-charcoal transition-colors hover:bg-light-surface-container-low disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span
              aria-live="polite"
              aria-label={`Quantity ${quantity}`}
              className="w-10 text-center text-label-lg font-semibold text-deep-charcoal tabular-nums"
            >
              {isInStock ? quantity : 0}
            </span>
            <button
              type="button"
              onClick={handleIncrease}
              disabled={!isInStock || quantity >= maxQty}
              aria-label="Increase quantity"
              className="inline-flex h-full w-10 items-center justify-center text-deep-charcoal transition-colors hover:bg-light-surface-container-low disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Add to Bag */}
          <button
            type="button"
            disabled={!isInStock || addPending}
            onClick={() => void handleAddToBag()}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-electric-blue px-6 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-light-surface-container disabled:text-light-outline disabled:hover:opacity-100"
          >
            {justAdded ? (
              <>
                <Check className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>Added to Bag</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>
                  {addPending ? "Adding..." : isInStock ? "Add to Bag" : "Out of Stock"}
                </span>
              </>
            )}
          </button>

          {/* Wishlist Toggle */}
          <button
            type="button"
            disabled={wishlistPending}
            onClick={() => void toggleWishlist(product.id, product.name)}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-deep-charcoal transition-colors duration-150 ease-out hover:border-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue disabled:opacity-60"
          >
            <Heart
              className={
                saved ? "h-5 w-5 fill-light-error text-light-error" : "h-5 w-5"
              }
              aria-hidden="true"
            />
          </button>
        </div>

        {isInStock && (
          <p className="text-body-sm text-light-on-surface-variant tabular-nums">
            {quantity >= maxQty
              ? `Maximum available stock reached (${maxQty}).`
              : `${product.stockCount} available in stock · Free shipping over $75`}
          </p>
        )}

        {/* Buy Now */}
        <button
          type="button"
          disabled={!isInStock}
          onClick={handleBuyNow}
          className="inline-flex h-11 w-full items-center justify-center rounded-full bg-deep-charcoal text-label-lg font-semibold text-light-on-secondary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-charcoal focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-light-surface-container disabled:text-light-outline disabled:hover:opacity-100"
        >
          {isInStock ? "Buy Now" : "Currently Unavailable"}
        </button>

        {/* Honest Prototype Notice for Buy Now */}
        {buyNowNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[8px] border border-light-outline-variant bg-warm-ivory p-3.5 text-body-sm text-deep-charcoal"
          >
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold">Checkout prototype not connected yet</p>
              <p className="text-light-on-surface-variant">
                Buy Now is preview-only in Phase 2.3. No order was placed and no
                payment was charged. Use{" "}
                <span className="font-medium text-deep-charcoal">Add to Bag</span>{" "}
                to update your bag counter, or{" "}
                <Link href="/shop" className="font-semibold text-electric-blue hover:underline">
                  continue browsing
                </Link>
                .
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Key Specs 2×2 Grid */}
      <dl className="grid grid-cols-2 gap-4 border-t border-light-outline-variant pt-5">
        {product.keySpecs.map((spec) => (
          <div key={spec.label}>
            <dt className="text-label-md font-medium text-light-on-surface-variant">
              {spec.label}
            </dt>
            <dd className="mt-0.5 text-body-md font-medium text-deep-charcoal tabular-nums">
              {spec.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
