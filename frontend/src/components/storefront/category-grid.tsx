import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HOMEPAGE_CATEGORIES } from "@/data/homepage";

export function CategoryGrid() {
  return (
    <section id="categories" aria-labelledby="categories-heading" className="scroll-mt-24 space-y-4 lg:space-y-6">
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
        {HOMEPAGE_CATEGORIES.map((category) => (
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
  );
}
