import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function AnnouncementBar() {
  return (
    <div className="bg-surface-dark text-on-surface-dark">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-2 md:px-8 lg:px-page-margin">
        <div className="hidden w-24 sm:block" aria-hidden="true" />

        {/* Mobile compact announcement */}
        <p className="flex-1 text-center text-label-sm font-semibold text-on-surface-dark sm:hidden">
          Up to 70% OFF • Free Shipping Over $75
        </p>

        {/* Desktop announcement */}
        <p className="hidden flex-1 text-center text-label-md font-medium text-on-surface-dark sm:block">
          <span>Up to 70% OFF on Premium Brands</span>
          <span className="mx-2 text-dark-on-surface-variant" aria-hidden="true">
            |
          </span>
          <span>Free International Shipping on Orders Over $75</span>
        </p>

        <Link
          href="/#deals"
          className="hidden shrink-0 items-center gap-1 text-label-md font-medium text-champagne-gold transition-opacity duration-150 ease-out hover:opacity-80 sm:inline-flex"
        >
          <span>Shop Now</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
