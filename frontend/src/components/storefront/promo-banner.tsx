import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function PromoBanner() {
  return (
    <section
      id="deals"
      aria-labelledby="promo-heading"
      className="scroll-mt-24 overflow-hidden rounded-lg border border-dark-outline-variant bg-surface-dark text-on-surface-dark"
    >
      <div className="grid grid-cols-1 items-center lg:grid-cols-12">
        <div className="flex flex-col gap-5 p-5 sm:p-8 md:p-10 lg:col-span-7 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-12 lg:py-10">
          <div className="max-w-md space-y-2">
            <span className="block text-label-sm font-semibold uppercase tracking-wider text-champagne-gold">
              Limited Time Offer
            </span>
            <h2
              id="promo-heading"
              className="text-headline-md font-semibold text-on-surface-dark text-balance lg:text-headline-lg"
            >
              Big Savings. Bigger Smiles.
            </h2>
            <p className="text-body-sm text-dark-on-surface-variant lg:text-body-md">
              Get up to 70% OFF on our seasonal international edit.
            </p>
          </div>
          <div className="shrink-0">
            <Link
              href="/shop?filter=deals"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-champagne-gold px-5 py-2.5 text-label-lg font-semibold text-on-champagne-gold transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne-gold lg:px-6 lg:py-3"
            >
              <span>Shop the Deal</span>
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="relative h-36 w-full bg-surface-dark sm:h-44 lg:col-span-5 lg:h-52">
          <Image
            src="/images/promo_bags.png"
            alt="Luxury matte black and champagne gold seasonal shopping bags"
            fill
            sizes="(max-width: 1024px) 100vw, 42vw"
            className="object-cover object-center"
          />
        </div>
      </div>
    </section>
  );
}
