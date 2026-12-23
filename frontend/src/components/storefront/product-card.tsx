"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, Heart, ShoppingBag, Star } from "lucide-react";
import type { HomepageProduct } from "@/data/homepage";
import { useStorefront } from "./storefront-provider";

interface ProductCardProps {
  product: HomepageProduct;
  layout?: "grid" | "list";
  inStock?: boolean;
  description?: string;
}

const badgeStyles = {
  trending: "bg-light-success-container text-light-on-success-container",
  bestseller: "bg-light-error-container text-light-on-error-container",
  new: "bg-light-primary-container text-light-on-primary-container",
} as const;

export function ProductCard({
  product,
  layout = "grid",
  inStock = true,
  description,
}: ProductCardProps) {
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    pendingCartKeys,
    pendingWishlistIds,
  } = useStorefront();
  const [justAdded, setJustAdded] = useState(false);

  const saved = isWishlisted(product.id);
  const wishlistPending = pendingWishlistIds.includes(product.id);
  const addPending = pendingCartKeys.some((key) =>
    key.startsWith(`add::${product.id}::`),
  );
  const isInlineBadge = product.badgeVariant === "bestseller";

  async function handleAddToBag() {
    if (!inStock || addPending) return;
    const ok = await addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      imageUrl: product.imageUrl,
      imageAlt: product.imageAlt,
      unitPrice: product.price,
      originalPrice: product.originalPrice,
      quantity: 1,
      maxStock: 12,
    });
    if (ok) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 900);
    }
  }

  if (layout === "list") {
    return (
      <article className="group flex flex-col gap-4 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 transition-all duration-150 ease-out hover:border-light-outline hover:shadow-[0_8px_24px_rgba(23,23,23,0.08)] sm:flex-row sm:items-center sm:gap-6">
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-sm bg-light-surface-container-lowest sm:w-48">
          <Link href={product.href} className="block h-full w-full">
            <Image
              src={product.imageUrl}
              alt={product.imageAlt}
              fill
              sizes="(max-width: 640px) 100vw, 192px"
              className="object-contain p-2 transition-transform duration-150 ease-out group-hover:scale-105"
            />
          </Link>
          <button
            type="button"
            disabled={wishlistPending}
            onClick={() => void toggleWishlist(product.id, product.name)}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            className="absolute right-1.5 top-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest/90 text-light-on-surface-variant backdrop-blur-sm transition-colors duration-150 ease-out hover:border-deep-charcoal hover:text-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue disabled:opacity-60"
          >
            <Heart
              className={saved ? "h-4 w-4 fill-light-error text-light-error" : "h-4 w-4"}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-label-sm tabular-nums ${badgeStyles[product.badgeVariant]}`}
              >
                {product.badgeLabel}
              </span>
              <span className="text-label-md text-light-on-surface-variant">
                {product.category}
              </span>
              {!inStock && (
                <span className="rounded-full bg-light-surface-container-low px-2.5 py-0.5 text-label-sm text-light-on-surface-variant">
                  Out of Stock
                </span>
              )}
            </div>

            <h3 className="text-title-lg font-semibold text-deep-charcoal">
              <Link href={product.href} className="transition-colors hover:text-electric-blue">
                {product.name}
              </Link>
            </h3>

            {description && (
              <p className="line-clamp-2 max-w-2xl text-body-sm text-light-on-surface-variant">
                {description}
              </p>
            )}

            <div className="flex items-center gap-1.5 pt-0.5">
              <Star
                className="h-4 w-4 fill-champagne-gold text-champagne-gold"
                aria-hidden="true"
              />
              <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                {product.rating.toFixed(1)} ({product.reviewCountLabel})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-surface-container-low pt-3">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-title-lg font-semibold text-deep-charcoal">
                ${product.price.toLocaleString()}
              </span>
              {product.originalPrice !== undefined && (
                <span className="text-body-sm text-light-on-surface-variant line-through">
                  ${product.originalPrice.toLocaleString()}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={!inStock || addPending}
              onClick={() => void handleAddToBag()}
              aria-label={inStock ? `Add ${product.name} to bag` : `${product.name} is out of stock`}
              className={
                !inStock
                  ? "inline-flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 py-2 text-label-md text-light-on-surface-variant opacity-70"
                  : justAdded
                    ? "inline-flex items-center gap-2 rounded-full bg-electric-blue px-4 py-2 text-label-md text-light-on-primary transition-colors duration-150 ease-out"
                    : "inline-flex items-center gap-2 rounded-full border border-electric-blue bg-electric-blue px-4 py-2 text-label-md text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
              }
            >
              {justAdded ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>{inStock ? "Add to Bag" : "Out of Stock"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col justify-between rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-3 transition-all duration-150 ease-out hover:border-light-outline hover:shadow-[0_8px_24px_rgba(23,23,23,0.08)] lg:p-4">
      <div>
        {/* Product Media + Wishlist Toggle */}
        <div className="relative mb-2.5 aspect-[4/3] w-full overflow-hidden rounded-sm bg-light-surface-container-lowest lg:mb-4">
          <Link href={product.href} className="block h-full w-full">
            <Image
              src={product.imageUrl}
              alt={product.imageAlt}
              fill
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 45vw, 300px"
              className="object-contain p-2 transition-transform duration-150 ease-out group-hover:scale-105 lg:p-3"
            />
          </Link>

          <button
            type="button"
            disabled={wishlistPending}
            onClick={() => void toggleWishlist(product.id, product.name)}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            className="absolute right-1.5 top-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest/90 text-light-on-surface-variant backdrop-blur-sm transition-colors duration-150 ease-out hover:border-deep-charcoal hover:text-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue disabled:opacity-60"
          >
            <Heart
              className={saved ? "h-4 w-4 fill-light-error text-light-error" : "h-4 w-4"}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Badge + Title + Rating */}
        <div className="flex flex-col gap-1.5">
          {isInlineBadge ? (
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-title-md font-semibold text-deep-charcoal">
                <Link
                  href={product.href}
                  className="transition-colors hover:text-electric-blue"
                >
                  <span className="sm:hidden">{product.shortName}</span>
                  <span className="hidden sm:inline">{product.name}</span>
                </Link>
              </h3>
              <span
                className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none tabular-nums lg:px-2.5 lg:py-1 lg:text-label-sm ${badgeStyles[product.badgeVariant]}`}
              >
                {product.badgeLabel}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none tabular-nums lg:px-2.5 lg:py-1 lg:text-label-sm ${badgeStyles[product.badgeVariant]}`}
                >
                  {product.badgeLabel}
                </span>
              </div>
              <h3 className="text-title-md font-semibold text-deep-charcoal">
                <Link
                  href={product.href}
                  className="transition-colors hover:text-electric-blue"
                >
                  <span className="sm:hidden">{product.shortName}</span>
                  <span className="hidden sm:inline">{product.name}</span>
                </Link>
              </h3>
            </>
          )}

          <div className="flex items-center gap-1 lg:gap-1.5">
            <Star
              className="h-3.5 w-3.5 fill-champagne-gold text-champagne-gold lg:h-4 lg:w-4"
              aria-hidden="true"
            />
            <span className="text-body-sm text-light-on-surface-variant tabular-nums">
              <span>{product.rating.toFixed(1)}</span>
              <span className="hidden sm:inline"> ({product.reviewCountLabel})</span>
            </span>
            {!inStock && (
              <span className="ml-auto rounded-full bg-light-surface-container-low px-2 py-0.5 text-[10px] font-semibold text-light-on-surface-variant">
                Out of Stock
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Price + Add to Bag */}
      <footer className="mt-3 flex items-center justify-between border-t border-light-surface-container-low pt-2 lg:mt-4">
        <div className="flex items-baseline gap-1.5 tabular-nums lg:gap-2">
          <span className="text-title-md font-semibold text-deep-charcoal lg:text-title-lg">
            ${product.price.toLocaleString()}
          </span>
          {product.originalPrice !== undefined && (
            <span className="text-body-sm text-light-on-surface-variant line-through">
              ${product.originalPrice.toLocaleString()}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!inStock || addPending}
          onClick={() => void handleAddToBag()}
          aria-label={
            inStock ? `Add ${product.name} to bag` : `${product.name} is out of stock`
          }
          className={
            !inStock
              ? "inline-flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-[8px] border border-light-outline-variant bg-light-surface-container-low text-light-outline opacity-60 lg:h-9 lg:w-9"
              : justAdded
                ? "inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-electric-blue bg-electric-blue text-light-on-primary transition-colors duration-150 ease-out lg:h-9 lg:w-9"
                : "inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest text-deep-charcoal transition-colors duration-150 ease-out hover:border-electric-blue hover:bg-electric-blue hover:text-light-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue lg:h-9 lg:w-9"
          }
        >
          {justAdded ? (
            <Check className="h-4 w-4 lg:h-[18px] lg:w-[18px]" aria-hidden="true" />
          ) : (
            <ShoppingBag className="h-4 w-4 lg:h-[18px] lg:w-[18px]" aria-hidden="true" />
          )}
        </button>
      </footer>
    </article>
  );
}
