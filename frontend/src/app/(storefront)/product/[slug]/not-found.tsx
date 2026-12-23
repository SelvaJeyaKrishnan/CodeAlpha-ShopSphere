import Link from "next/link";
import { ArrowLeft, PackageSearch } from "lucide-react";

export default function ProductNotFound() {
  return (
    <main className="mx-auto flex max-w-[1440px] items-center justify-center px-4 py-16 md:px-8 lg:px-page-margin lg:py-24">
      <div className="w-full max-w-lg rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-8 text-center sm:p-10">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
          <PackageSearch className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="mt-5 text-label-sm font-semibold uppercase tracking-wider text-electric-blue">
          404 · Product Unavailable
        </p>

        <h1 className="mt-2 text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
          Product not found
        </h1>

        <p className="mt-2 text-body-md text-light-on-surface-variant text-pretty">
          We couldn&apos;t find the item you&apos;re looking for. It may have been
          moved, discontinued, or the link may contain a typo.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/shop"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-electric-blue px-6 py-2.5 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 sm:w-auto"
          >
            Browse All Products
          </Link>
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-6 py-2.5 text-label-lg font-semibold text-deep-charcoal transition-colors duration-150 ease-out hover:border-deep-charcoal sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
