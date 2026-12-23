"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ProductGalleryImage } from "@/data/product-details";

interface ProductGalleryProps {
  images: ProductGalleryImage[];
  productName: string;
  discountBadge?: string;
}

export function ProductGallery({
  images,
  productName,
  discountBadge,
}: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeImage = images[selectedIndex] ?? images[0];

  if (!activeImage) return null;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Main Studio Frame */}
      <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest sm:aspect-[4/3]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeImage.url}-${selectedIndex}`}
            initial={{ opacity: 0.35 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.35 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="relative h-full w-full"
          >
            <Image
              src={activeImage.url}
              alt={activeImage.alt}
              fill
              priority={selectedIndex === 0}
              sizes="(max-width: 1024px) 100vw, 56vw"
              className={
                activeImage.fit === "cover"
                  ? "object-cover object-center"
                  : "object-contain p-6 sm:p-10"
              }
            />
          </motion.div>
        </AnimatePresence>

        {discountBadge && (
          <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-electric-blue px-2.5 py-1 text-label-sm font-semibold tabular-nums text-light-on-primary lg:hidden">
            {discountBadge}
          </span>
        )}
      </div>

      {/* Selectable Thumbnails */}
      <div
        role="group"
        aria-label={`${productName} image gallery`}
        className="grid grid-cols-4 gap-2.5 sm:gap-3"
      >
        {images.map((image, idx) => {
          const active = idx === selectedIndex;
          return (
            <button
              key={`${image.url}-${idx}`}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-pressed={active}
              aria-label={`View image ${idx + 1}: ${image.alt}`}
              className={
                active
                  ? "relative aspect-[4/3] overflow-hidden rounded-[8px] border-2 border-electric-blue bg-light-surface-container-lowest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-1"
                  : "relative aspect-[4/3] overflow-hidden rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest transition-colors duration-150 ease-out hover:border-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
              }
            >
              <Image
                src={image.url}
                alt=""
                fill
                sizes="(max-width: 1024px) 22vw, 140px"
                className={
                  image.fit === "cover"
                    ? "object-cover object-center"
                    : "object-contain p-1.5 sm:p-2"
                }
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
