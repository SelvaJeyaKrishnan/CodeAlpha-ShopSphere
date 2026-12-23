import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { ProductCard } from "@/components/storefront";
import type { CatalogueProduct } from "@/data/catalogue";
import type {
  ProductReviewItem,
  ProductSpecItem,
} from "@/data/product-details";

export function ProductSpecifications({
  specifications,
}: {
  specifications: ProductSpecItem[];
}) {
  return (
    <section
      aria-labelledby="specifications-heading"
      className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8"
    >
      <h2
        id="specifications-heading"
        className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-md"
      >
        Product Information &amp; Specifications
      </h2>
      <dl className="divide-y divide-light-surface-container-low border-t border-light-outline-variant">
        {specifications.map((spec) => (
          <div
            key={spec.label}
            className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4"
          >
            <dt className="text-label-md font-medium text-light-on-surface-variant sm:text-body-md">
              {spec.label}
            </dt>
            <dd className="text-body-md text-deep-charcoal sm:col-span-2 tabular-nums">
              {spec.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ProductReviews({
  rating,
  reviews,
}: {
  rating: number;
  reviews: ProductReviewItem[];
}) {
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="scroll-mt-24 space-y-6 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:p-8"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="reviews-heading"
          className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-md"
        >
          Verified Customer Reviews
        </h2>
        <span className="shrink-0 text-label-lg font-semibold text-electric-blue tabular-nums">
          {rating.toFixed(1)} / 5.0
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {reviews.map((review) => (
          <article
            key={review.id}
            className="space-y-2.5 border-t border-light-outline-variant pt-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-title-md font-semibold text-deep-charcoal">
                {review.author}
              </span>
              <span className="text-body-sm text-light-on-surface-variant">
                Verified Buyer
              </span>
            </div>
            <div
              className="flex items-center justify-between"
              aria-label={`${review.rating} out of 5 stars`}
            >
              <div className="flex items-center gap-0.5">
                {Array.from({ length: review.rating }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-3.5 w-3.5 fill-champagne-gold text-champagne-gold"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="text-body-sm text-light-on-surface-variant">
                {review.date}
              </span>
            </div>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              &ldquo;{review.comment}&rdquo;
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function RelatedProducts({
  products,
}: {
  products: CatalogueProduct[];
}) {
  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="related-heading"
      className="space-y-4 lg:space-y-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="related-heading"
          className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-lg"
        >
          Related Products
        </h2>
        <Link
          href="/shop"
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
