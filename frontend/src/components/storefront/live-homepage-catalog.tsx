"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ProductCard, PromoBanner } from "@/components/storefront";
import { ErrorState } from "@/components/ui";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  mapApiCategoryToHomepage,
  mapApiProductToCatalogue,
} from "@/lib/catalog-mappers";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import type { CatalogueProduct } from "@/data/catalogue";
import type { HomepageCategory } from "@/data/homepage";

function ShelfSkeleton({ title }: { title: string }) {
  return (
    <section className="space-y-4 lg:space-y-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-lg">
          {title}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-72 animate-pulse rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4"
          />
        ))}
      </div>
    </section>
  );
}

function LiveProductShelf({
  id,
  headingId,
  title,
  viewAllHref,
  products,
}: {
  id: string;
  headingId: string;
  title: string;
  viewAllHref: string;
  products: CatalogueProduct[];
}) {
  if (products.length === 0) return null;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-24 space-y-4 lg:space-y-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id={headingId}
          className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-lg"
        >
          {title}
        </h2>
        <Link
          href={viewAllHref}
          className="inline-flex shrink-0 items-center gap-1 text-label-md font-medium text-electric-blue transition-opacity duration-150 ease-out hover:opacity-80 lg:text-label-lg lg:font-semibold"
        >
          <span>View All</span>
          <ArrowRight className="hidden h-[18px] w-[18px] lg:inline-block" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            inStock={product.inStock}
          />
        ))}
      </div>
    </section>
  );
}

export function LiveHomepageCatalog() {
  const [categories, setCategories] = useState<HomepageCategory[]>([]);
  const [trending, setTrending] = useState<CatalogueProduct[]>([]);
  const [bestSellers, setBestSellers] = useState<CatalogueProduct[]>([]);
  const [newArrivals, setNewArrivals] = useState<CatalogueProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      categoryService.listCategories(controller.signal),
      productService.listProducts({ trending: true, pageSize: 4 }, controller.signal),
      productService.listProducts({ bestseller: true, pageSize: 4 }, controller.signal),
      productService.listProducts({ isNew: true, pageSize: 4 }, controller.signal),
    ])
      .then(([catRes, trendingRes, bestRes, newRes]) => {
        if (controller.signal.aborted) return;
        setCategories(catRes.items.map(mapApiCategoryToHomepage));
        setTrending(trendingRes.items.map((p, i) => mapApiProductToCatalogue(p, i)));
        setBestSellers(bestRes.items.map((p, i) => mapApiProductToCatalogue(p, i)));
        setNewArrivals(newRes.items.map((p, i) => mapApiProductToCatalogue(p, i)));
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
        setErrorMessage(
          getApiErrorMessage(err, "Unable to load live products from the ShopSphere API."),
        );
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  if (errorMessage) {
    return (
      <>
        <ErrorState
          title="Unable to load live catalogue"
          message={errorMessage}
          onRetry={() => {
            setIsLoading(true);
            setErrorMessage(null);
            setReloadKey((k) => k + 1);
          }}
        />
        <PromoBanner />
      </>
    );
  }

  if (isLoading) {
    return (
      <>
        <section
          id="categories"
          aria-labelledby="categories-heading"
          className="scroll-mt-24 space-y-4 lg:space-y-6"
        >
          <h2
            id="categories-heading"
            className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-lg"
          >
            Shop by Category
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4"
              />
            ))}
          </div>
        </section>
        <ShelfSkeleton title="Trending Products" />
        <PromoBanner />
        <ShelfSkeleton title="Best Sellers" />
        <ShelfSkeleton title="New Arrivals" />
      </>
    );
  }

  return (
    <>
      {/* Live Categories */}
      <section
        id="categories"
        aria-labelledby="categories-heading"
        className="scroll-mt-24 space-y-4 lg:space-y-6"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="categories-heading"
            className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-lg"
          >
            Shop by Category
          </h2>
          <Link
            href="/shop#categories"
            className="inline-flex shrink-0 items-center gap-1 text-label-md font-medium text-electric-blue transition-opacity duration-150 ease-out hover:opacity-80 lg:text-label-lg lg:font-semibold"
          >
            <span>View All</span>
            <ArrowRight className="hidden h-[18px] w-[18px] lg:inline-block" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 items-stretch gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={category.href}
              className="group flex h-full flex-col items-center rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-3 text-center transition-all duration-150 ease-out hover:border-deep-charcoal hover:shadow-[0_4px_16px_rgba(23,23,23,0.06)] lg:p-4"
            >
              <div className="relative mb-2 aspect-[4/3] w-full overflow-hidden rounded-sm bg-light-surface-container-lowest p-1.5 lg:mb-3 lg:p-2">
                <Image
                  src={category.imageUrl}
                  alt={category.imageAlt}
                  fill
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 180px"
                  className="object-contain p-1 transition-transform duration-150 ease-out group-hover:scale-105"
                />
              </div>
              <h3 className="text-label-md font-medium text-deep-charcoal lg:text-label-lg lg:font-semibold">
                {category.name}
              </h3>
            </Link>
          ))}
        </div>
      </section>

      <LiveProductShelf
        id="trending"
        headingId="trending-heading"
        title="Trending Products"
        viewAllHref="/shop?filter=trending"
        products={trending}
      />

      <PromoBanner />

      <LiveProductShelf
        id="best-sellers"
        headingId="bestsellers-heading"
        title="Best Sellers"
        viewAllHref="/shop?filter=bestsellers"
        products={bestSellers}
      />

      <LiveProductShelf
        id="new-arrivals"
        headingId="new-arrivals-heading"
        title="New Arrivals"
        viewAllHref="/shop?filter=new"
        products={newArrivals}
      />
    </>
  );
}
