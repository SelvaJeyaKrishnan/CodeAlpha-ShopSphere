"use client";

import { useId } from "react";
import {
  CATALOGUE_CATEGORIES,
  PRICE_PRESETS,
  type RatingFilter,
} from "@/data/catalogue";

export interface CatalogueFilterState {
  categories: string[];
  minPrice: string;
  maxPrice: string;
  rating: RatingFilter;
  inStockOnly: boolean;
  discount20Plus: boolean;
}

interface FilterControlsProps {
  filters: CatalogueFilterState;
  categoryCounts: Record<string, number>;
  onToggleCategory: (slug: string) => void;
  onChangeMinPrice: (value: string) => void;
  onChangeMaxPrice: (value: string) => void;
  onApplyPricePreset: (min: string, max: string) => void;
  onChangeRating: (rating: RatingFilter) => void;
  onToggleInStock: () => void;
  onToggleDiscount20: () => void;
}

export function FilterControls({
  filters,
  categoryCounts,
  onToggleCategory,
  onChangeMinPrice,
  onChangeMaxPrice,
  onApplyPricePreset,
  onChangeRating,
  onToggleInStock,
  onToggleDiscount20,
}: FilterControlsProps) {
  const radioName = useId();
  const minInputId = useId();
  const maxInputId = useId();

  return (
    <div className="space-y-6">
      {/* Category Checkboxes */}
      <fieldset className="space-y-3">
        <legend className="text-label-lg font-semibold text-deep-charcoal">
          Category
        </legend>
        <div className="space-y-2.5">
          {CATALOGUE_CATEGORIES.map((category) => {
            const checked = filters.categories.includes(category.slug);
            const count = categoryCounts[category.slug] ?? 0;
            return (
              <label
                key={category.slug}
                className="flex cursor-pointer items-center justify-between gap-2 text-body-md text-deep-charcoal"
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCategory(category.slug)}
                    className="h-4 w-4 rounded-[4px] border-light-outline accent-electric-blue focus-visible:ring-2 focus-visible:ring-electric-blue"
                  />
                  <span>{category.name}</span>
                </span>
                <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                  {count}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Price Range */}
      <div className="space-y-3 border-t border-light-outline-variant pt-5">
        <h3 className="text-label-lg font-semibold text-deep-charcoal">
          Price Range
        </h3>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label htmlFor={minInputId} className="sr-only">
              Minimum price in dollars
            </label>
            <input
              id={minInputId}
              type="number"
              min={0}
              max={10000}
              inputMode="numeric"
              value={filters.minPrice}
              onChange={(event) => onChangeMinPrice(event.target.value)}
              placeholder="Min"
              className="w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm text-deep-charcoal tabular-nums placeholder:text-light-on-surface-variant focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
            />
          </div>
          <span className="text-light-on-surface-variant" aria-hidden="true">
            –
          </span>
          <div className="flex-1">
            <label htmlFor={maxInputId} className="sr-only">
              Maximum price in dollars
            </label>
            <input
              id={maxInputId}
              type="number"
              min={0}
              max={10000}
              inputMode="numeric"
              value={filters.maxPrice}
              onChange={(event) => onChangeMaxPrice(event.target.value)}
              placeholder="Max"
              className="w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm text-deep-charcoal tabular-nums placeholder:text-light-on-surface-variant focus:border-electric-blue focus:bg-light-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-electric-blue"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const active =
              filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={active}
                onClick={() => onApplyPricePreset(preset.min, preset.max)}
                className={
                  active
                    ? "rounded-full bg-light-primary-container px-2.5 py-1 text-label-sm text-light-on-primary-container"
                    : "rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1 text-label-sm text-light-on-surface-variant transition-colors duration-150 ease-out hover:border-deep-charcoal hover:text-deep-charcoal"
                }
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Rating */}
      <div className="border-t border-light-outline-variant pt-5">
        <fieldset className="space-y-3">
          <legend className="text-label-lg font-semibold text-deep-charcoal">
            Customer Rating
          </legend>
          <div className="space-y-2.5">
            {(
              [
                { value: "all", label: "All ratings" },
                { value: "4.5", label: "4.5 stars & up" },
                { value: "4.0", label: "4.0 stars & up" },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-2.5 text-body-md text-deep-charcoal"
              >
                <input
                  type="radio"
                  name={radioName}
                  value={option.value}
                  checked={filters.rating === option.value}
                  onChange={() => onChangeRating(option.value)}
                  className="h-4 w-4 border-light-outline accent-electric-blue focus-visible:ring-2 focus-visible:ring-electric-blue"
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {/* Availability & Deals */}
      <div className="border-t border-light-outline-variant pt-5">
        <fieldset className="space-y-3">
          <legend className="text-label-lg font-semibold text-deep-charcoal">
            Availability
          </legend>
          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-center gap-2.5 text-body-md text-deep-charcoal">
              <input
                type="checkbox"
                checked={filters.inStockOnly}
                onChange={onToggleInStock}
                className="h-4 w-4 rounded-[4px] border-light-outline accent-electric-blue focus-visible:ring-2 focus-visible:ring-electric-blue"
              />
              <span>In Stock Only</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-body-md text-deep-charcoal">
              <input
                type="checkbox"
                checked={filters.discount20Plus}
                onChange={onToggleDiscount20}
                className="h-4 w-4 rounded-[4px] border-light-outline accent-electric-blue focus-visible:ring-2 focus-visible:ring-electric-blue"
              />
              <span>20% OFF or more</span>
            </label>
          </div>
        </fieldset>
      </div>
    </div>
  );
}
