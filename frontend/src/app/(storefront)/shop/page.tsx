import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogueClient } from "@/components/catalogue";

export const metadata: Metadata = {
  title: "Shop All Products",
  description:
    "Browse ShopSphere's curated catalogue of electronics, fashion, home & living, beauty, sports, and everyday accessories.",
};

function CatalogueSkeleton() {
  return (
    <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 md:px-8 lg:px-page-margin">
      <div className="space-y-2 border-b border-light-outline-variant pb-5">
        <div className="h-4 w-28 animate-pulse rounded bg-light-surface-container-low" />
        <div className="h-8 w-56 animate-pulse rounded bg-light-surface-container-low" />
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="hidden h-96 animate-pulse rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest lg:col-span-3 lg:block" />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:col-span-9 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4"
            />
          ))}
        </div>
      </div>
    </main>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<CatalogueSkeleton />}>
      <CatalogueClient />
    </Suspense>
  );
}
