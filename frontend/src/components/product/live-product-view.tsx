"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PackageX, Star } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  mapApiProductToCatalogue,
  mapApiProductToDetail,
} from "@/lib/catalog-mappers";
import { productService } from "@/services/product.service";
import type { CatalogueProduct } from "@/data/catalogue";
import type { ProductDetail } from "@/data/product-details";
import { ProductBuyBox } from "./product-buy-box";
import { ProductSpecifications, RelatedProducts } from "./product-details-sections";
import { ProductGallery } from "./product-gallery";

export function LiveProductView({ slug }: { slug: string }) {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<CatalogueProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      productService.getProductBySlug(slug, controller.signal),
      productService.getRelatedProducts(slug, 4, controller.signal).catch(() => ({ items: [] })),
    ])
      .then(([{ product: apiProduct }, relatedRes]) => {
        if (controller.signal.aborted) return;
        setProduct(mapApiProductToDetail(apiProduct));
        setRelated(relatedRes.items.map((item, idx) => mapApiProductToCatalogue(item, idx)));
        setNotFoundError(false);
        setErrorMessage(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        if (err instanceof ApiError && err.status === 404) {
          setNotFoundError(true);
          setErrorMessage(null);
        } else {
          setErrorMessage(getApiErrorMessage(err, "Unable to load product details."));
        }
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [slug, reloadKey]);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-12 md:px-8 lg:px-page-margin">
        <LoadingState label="Loading product details..." />
      </main>
    );
  }

  if (notFoundError) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-16 md:px-8 lg:px-page-margin">
        <div className="mx-auto flex max-w-md flex-col items-center rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-10 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
            <PackageX className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-headline-md font-semibold text-deep-charcoal">
            Product Not Found
          </h1>
          <p className="mt-2 text-body-sm text-light-on-surface-variant">
            We couldn&apos;t find a product matching &ldquo;{slug}&rdquo;. It may have been
            removed or is temporarily unavailable.
          </p>
          <Link
            href="/shop"
            className="mt-6 rounded-full bg-electric-blue px-6 py-2.5 text-label-md font-semibold text-light-on-primary hover:opacity-90"
          >
            Browse All Products
          </Link>
        </div>
      </main>
    );
  }

  if (errorMessage || !product) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-12 md:px-8 lg:px-page-margin">
        <ErrorState
          title="Could not load product"
          message={errorMessage ?? "Unable to fetch product details from the API."}
          onRetry={() => {
            setIsLoading(true);
            setErrorMessage(null);
            setReloadKey((k) => k + 1);
          }}
        />
      </main>
    );
  }

  return (
    <main
      id="top"
      className="mx-auto max-w-[1440px] space-y-8 px-4 py-5 md:px-8 lg:space-y-12 lg:px-page-margin lg:py-8"
    >
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-body-sm text-light-on-surface-variant"
      >
        <Link href="/" className="hover:text-deep-charcoal">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/shop?category=${encodeURIComponent(product.categorySlug)}`}
          className="hover:text-deep-charcoal"
        >
          {product.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-deep-charcoal">{product.name}</span>
      </nav>

      {/* Main Split: Gallery + Buy Box */}
      <section
        aria-label="Product overview"
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8"
      >
        <div className="lg:col-span-7">
          <ProductGallery
            images={product.gallery}
            productName={product.name}
            discountBadge={
              product.discountPercent ? `${product.discountPercent}% OFF` : undefined
            }
          />
        </div>

        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <ProductBuyBox product={product} />
        </div>
      </section>

      {/* Specifications Table */}
      <ProductSpecifications specifications={product.specifications} />

      {/* Customer Reviews Summary */}
      <section
        id="reviews"
        aria-labelledby="reviews-heading"
        className="scroll-mt-24 space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="reviews-heading"
            className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-md"
          >
            Customer Ratings
          </h2>
          <span className="inline-flex items-center gap-1.5 text-label-lg font-semibold text-electric-blue tabular-nums">
            <Star className="h-4 w-4 fill-champagne-gold text-champagne-gold" aria-hidden="true" />
            <span>{product.rating.toFixed(1)} / 5.0</span>
          </span>
        </div>
        <p className="text-body-sm text-light-on-surface-variant">
          Summary rating ({product.reviewCountLabel}) loaded from the catalog record.
          Individual written review threads will appear once customer reviews are added
          to the database.
        </p>
      </section>

      {/* Related Products */}
      <RelatedProducts products={related} />
    </main>
  );
}
