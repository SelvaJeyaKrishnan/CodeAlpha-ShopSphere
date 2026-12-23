"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronRight, Sparkles } from "lucide-react";
import { HERO_SLIDES } from "@/data/homepage";

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const slide = HERO_SLIDES[activeIndex] ?? HERO_SLIDES[0]!;

  return (
    <section
      aria-labelledby="hero-heading"
      className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-low"
    >
      <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
        {/* Image column renders first on mobile (matching Stitch mobile), right on desktop */}
        <div className="relative order-1 aspect-[16/10] w-full bg-light-surface-container lg:order-2 lg:col-span-6 lg:aspect-auto lg:min-h-[460px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0.4, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.4 }}
              transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
              className="relative h-full w-full"
            >
              <Image
                src={slide.imageUrl}
                alt={slide.imageAlt}
                fill
                priority={activeIndex === 0}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className={
                  slide.id === "studio-audio"
                    ? "object-contain bg-light-surface-container-lowest p-8"
                    : "object-cover object-center"
                }
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Copy Column */}
        <div className="order-2 flex flex-col justify-between gap-6 p-5 sm:p-8 md:p-12 lg:order-1 lg:col-span-6 lg:gap-8 lg:p-14">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
              className="space-y-4 lg:space-y-6"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1 lg:gap-2 lg:px-3.5 lg:py-1.5">
                <Sparkles
                  className="h-3.5 w-3.5 text-electric-blue lg:h-4 lg:w-4"
                  aria-hidden="true"
                />
                <span className="text-label-sm font-semibold text-deep-charcoal lg:text-label-md lg:font-medium">
                  {slide.eyebrow}
                </span>
              </div>

              <h1
                id="hero-heading"
                className="text-display-lg-mobile font-bold text-deep-charcoal text-balance lg:text-display-lg"
              >
                {slide.headlinePrimary}
                <span className="block text-electric-blue">{slide.headlineAccent}</span>
              </h1>

              <p className="max-w-md text-body-md text-light-on-surface-variant text-pretty lg:text-body-lg">
                {slide.description}
              </p>

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 lg:pt-2">
                <Link
                  href={slide.primaryCtaHref}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-electric-blue px-6 py-3 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2 sm:w-auto"
                >
                  <span>{slide.primaryCtaLabel}</span>
                  <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
                </Link>

                <Link
                  href={slide.secondaryCtaHref}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-6 py-3 text-label-lg font-semibold text-deep-charcoal transition-colors duration-150 ease-out hover:border-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-2 sm:w-auto"
                >
                  <span>{slide.secondaryCtaLabel}</span>
                  <ChevronRight
                    className="hidden h-[18px] w-[18px] sm:inline-block"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Editorial Slide Indicators */}
          <div
            className="flex items-center gap-2 pt-1"
            role="tablist"
            aria-label="Featured collection slides"
          >
            {HERO_SLIDES.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Show slide ${idx + 1}: ${item.eyebrow}`}
                  onClick={() => setActiveIndex(idx)}
                  className={
                    isSelected
                      ? "h-1.5 w-6 rounded-full bg-electric-blue transition-all duration-150 ease-out"
                      : "h-1.5 w-1.5 rounded-full bg-light-outline-variant transition-all duration-150 ease-out hover:bg-light-outline"
                  }
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
