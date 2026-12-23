import { Star } from "lucide-react";
import { CUSTOMER_TESTIMONIALS } from "@/data/homepage";

export function TestimonialsSection() {
  return (
    <section
      aria-labelledby="testimonials-heading"
      className="space-y-4 lg:space-y-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2
            id="testimonials-heading"
            className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-lg"
          >
            What Our Customers Say
          </h2>
          <p className="mt-1 text-body-sm text-light-on-surface-variant lg:text-body-md">
            Verified feedback from international ShopSphere buyers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-5">
        {CUSTOMER_TESTIMONIALS.map((item) => (
          <figure
            key={item.id}
            className="flex h-full flex-col justify-between rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 lg:p-6"
          >
            <div className="space-y-3">
              <div
                className="flex items-center gap-0.5"
                aria-label={`${item.rating} out of 5 stars`}
              >
                {Array.from({ length: item.rating }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-4 w-4 fill-champagne-gold text-champagne-gold"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <blockquote className="text-body-md text-deep-charcoal text-pretty">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
            </div>

            <figcaption className="mt-5 border-t border-light-surface-container-low pt-3.5">
              <p className="text-label-lg font-semibold text-deep-charcoal">
                {item.author}
              </p>
              <p className="text-body-sm text-light-on-surface-variant">
                {item.location} · Verified buyer — {item.productPurchased}
              </p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
