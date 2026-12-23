"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/storefront";
import { ErrorState, LoadingState } from "@/components/ui";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { mapApiProductToCatalogue } from "@/lib/catalog-mappers";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import {
  PRODUCTS_PER_PAGE,
  type CatalogueProduct,
  type CollectionFilter,
  type RatingFilter,
  type SortOption,
} from "@/data/catalogue";
import type { ApiCategory, ApiPagination, ApiProductListQuery } from "@/types/api";
import {
  FilterControls,
  type CatalogueFilterState,
} from "./filter-controls";

function parseInitialCollection(raw: string | null): CollectionFilter {
  if (raw === "deals" || raw === "trending" || raw === "bestsellers" || raw === "new") {
    return raw;
  }
  return "all";
}

const COLLECTION_LABELS: Record<Exclude<CollectionFilter, "all">, string> = {
  deals: "Deals & Offers",
  trending: "Trending",
  bestsellers: "Best Sellers",
  new: "New Arrivals",
};

const EMPTY_FILTERS: CatalogueFilterState = {
  categories: [],
  minPrice: "",
  maxPrice: "",
  rating: "all",
  inStockOnly: false,
  discount20Plus: false,
};

const LIVE_SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "recommended", label: "Sort: Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
];

function mapSortToApi(sort: SortOption): ApiProductListQuery["sort"] {
  switch (sort) {
    case "price-asc":
      return "price_asc";
    case "price-desc":
      return "price_desc";
    case "rating":
      return "rating";
    case "recommended":
    default:
      return "featured";
  }
}

export function CatalogueClient() {
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();

  const [syncedParamsKey, setSyncedParamsKey] = useState(searchParamsKey);
  const [query, setQuery] = useState<string>(() => searchParams.get("q") ?? "");
  const [collection, setCollection] = useState<CollectionFilter>(() =>
    parseInitialCollection(searchParams.get("filter")),
  );
  const [filters, setFilters] = useState<CatalogueFilterState>(() => {
    const initialCat = searchParams.get("category") ?? searchParams.get("cat");
    return {
      ...EMPTY_FILTERS,
      categories: initialCat ? [initialCat.trim().toLowerCase()] : [],
      discount20Plus: searchParams.get("filter") === "deals",
    };
  });
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [products, setProducts] = useState<CatalogueProduct[]>([]);
  const [pagination, setPagination] = useState<ApiPagination>({
    currentPage: 1,
    pageSize: PRODUCTS_PER_PAGE,
    totalItems: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Sync local filter/search state when navigating between `/shop?...` URLs client-side
  // (e.g. submitting the header search bar or clicking Deals / New Arrivals while on `/shop`).
  if (searchParamsKey !== syncedParamsKey) {
    setSyncedParamsKey(searchParamsKey);
    const nextCat = searchParams.get("category") ?? searchParams.get("cat");
    const nextFilter = searchParams.get("filter");
    setQuery(searchParams.get("q") ?? "");
    setCollection(parseInitialCollection(nextFilter));
    setFilters({
      ...EMPTY_FILTERS,
      categories: nextCat ? [nextCat.trim().toLowerCase()] : [],
      discount20Plus: nextFilter === "deals",
    });
    setCurrentPage(1);
    setIsLoading(true);
  }

  // Load live categories once from Express API.
  useEffect(() => {
    const controller = new AbortController();
    categoryService
      .listCategories(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setCategories(res.items);
        }
      })
      .catch(() => {
        // Product query error state surfaces API outage cleanly.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const minNum = filters.minPrice !== "" ? Number(filters.minPrice) : null;
    const maxNum = filters.maxPrice !== "" ? Number(filters.maxPrice) : null;

    const apiQuery: ApiProductListQuery = {
      page: currentPage,
      pageSize: PRODUCTS_PER_PAGE,
      sort: mapSortToApi(sortBy),
    };

    const trimmedSearch = query.trim();
    if (trimmedSearch) apiQuery.search = trimmedSearch;
    if (filters.categories.length === 1) apiQuery.category = filters.categories[0];
    if (minNum !== null && Number.isFinite(minNum) && minNum >= 0) {
      apiQuery.minPriceCents = Math.round(minNum * 100);
    }
    if (maxNum !== null && Number.isFinite(maxNum) && maxNum >= 0) {
      apiQuery.maxPriceCents = Math.round(maxNum * 100);
    }
    if (filters.rating !== "all") apiQuery.minRating = Number(filters.rating);
    if (filters.inStockOnly) apiQuery.inStock = true;
    if (filters.discount20Plus || collection === "deals") apiQuery.discounted = true;
    if (collection === "trending") apiQuery.trending = true;
    if (collection === "bestsellers") apiQuery.bestseller = true;
    if (collection === "new") apiQuery.isNew = true;

    productService
      .listProducts(apiQuery, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;

        let mapped = res.items.map((item, idx) => mapApiProductToCatalogue(item, idx));
        if (filters.categories.length > 1) {
          mapped = mapped.filter((p) => filters.categories.includes(p.categorySlug));
        }
        if (filters.discount20Plus) {
          mapped = mapped.filter((p) => (p.discountPercent ?? 0) >= 20);
        }

        setProducts(mapped);
        setPagination(res.pagination);
        setErrorMessage(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setProducts([]);
        setErrorMessage(
          getApiErrorMessage(err, "Unable to load products from the ShopSphere API."),
        );
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [collection, currentPage, filters, query, reloadKey, sortBy]);

  // Keep drawer accessible via Escape key and lock background scroll while open.
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of categories) {
      counts[cat.slug] = cat.productCount;
    }
    return counts;
  }, [categories]);

  const getCategoryLabel = useCallback(
    (slug: string) =>
      categories.find((cat) => cat.slug === slug)?.name ??
      slug.charAt(0).toUpperCase() + slug.slice(1),
    [categories],
  );

  const activeFilterCount =
    filters.categories.length +
    (filters.minPrice !== "" || filters.maxPrice !== "" ? 1 : 0) +
    (filters.rating !== "all" ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0) +
    (filters.discount20Plus ? 1 : 0) +
    (collection !== "all" ? 1 : 0);

  const hasAnyFilterOrQuery = activeFilterCount > 0 || query.trim() !== "";

  function resetAll() {
    setQuery("");
    setCollection("all");
    setFilters(EMPTY_FILTERS);
    setSortBy("recommended");
    setCurrentPage(1);
  }

  function handleToggleCategory(slug: string) {
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(slug)
        ? prev.categories.filter((c) => c !== slug)
        : [...prev.categories, slug],
    }));
    setCurrentPage(1);
  }

  function handlePricePreset(min: string, max: string) {
    setFilters((prev) => {
      const same = prev.minPrice === min && prev.maxPrice === max;
      return {
        ...prev,
        minPrice: same ? "" : min,
        maxPrice: same ? "" : max,
      };
    });
    setCurrentPage(1);
  }

  function handleRatingChange(rating: RatingFilter) {
    setFilters((prev) => ({ ...prev, rating }));
    setCurrentPage(1);
  }

  const pageHeading =
    collection !== "all"
      ? COLLECTION_LABELS[collection]
      : filters.categories.length === 1
        ? getCategoryLabel(filters.categories[0]!)
        : "All Products";

  return (
    <main
      id="top"
      className="mx-auto max-w-[1440px] space-y-6 px-4 py-5 md:px-8 lg:space-y-8 lg:px-page-margin lg:py-8"
    >
      {/* Breadcrumb + Heading + Controls */}
      <div className="space-y-3 border-b border-light-outline-variant pb-5">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link href="/" className="hover:text-deep-charcoal">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-deep-charcoal">Shop All</span>
        </nav>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-headline-md font-semibold text-deep-charcoal lg:text-headline-lg">
              {pageHeading}
            </h1>
            <p
              aria-live="polite"
              className="mt-1 text-body-sm text-light-on-surface-variant tabular-nums lg:text-body-md"
            >
              {isLoading
                ? "Loading live catalogue..."
                : errorMessage
                  ? "Unable to load product count"
                  : `Showing ${products.length} of ${pagination.totalItems} matching products`}
            </p>
          </div>

          {/* Search + Sort + View Switcher */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter catalogue by keyword"
                placeholder="Search catalogue..."
                className="w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest py-2 pl-9 pr-8 text-body-sm text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-electric-blue focus:outline-none focus:ring-1 focus:ring-electric-blue [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setCurrentPage(1);
                  }}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-deep-charcoal"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-expanded={drawerOpen}
                aria-controls="mobile-filter-drawer"
                className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2 text-label-md font-semibold text-deep-charcoal transition-colors duration-150 ease-out hover:border-deep-charcoal lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                </span>
              </button>

              <div>
                <label htmlFor="catalogue-sort" className="sr-only">
                  Sort products
                </label>
                <select
                  id="catalogue-sort"
                  value={sortBy}
                  onChange={(event) => {
                    setSortBy(event.target.value as SortOption);
                    setCurrentPage(1);
                  }}
                  className="w-full whitespace-nowrap rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest py-2 pl-3 pr-2.5 text-label-md font-medium text-deep-charcoal focus:border-electric-blue focus:outline-none focus:ring-1 focus:ring-electric-blue sm:w-auto"
                >
                  {LIVE_SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hidden rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-0.5 sm:inline-flex">
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                  onClick={() => setViewMode("grid")}
                  className={
                    viewMode === "grid"
                      ? "inline-flex h-8 w-8 items-center justify-center rounded-[4px] bg-light-surface-container-low text-deep-charcoal"
                      : "inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-light-on-surface-variant hover:text-deep-charcoal"
                  }
                >
                  <LayoutGrid className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                  className={
                    viewMode === "list"
                      ? "inline-flex h-8 w-8 items-center justify-center rounded-[4px] bg-light-surface-container-low text-deep-charcoal"
                      : "inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-light-on-surface-variant hover:text-deep-charcoal"
                  }
                >
                  <List className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {collection !== "all" && (
          <button
            type="button"
            onClick={() => {
              setCollection("all");
              setCurrentPage(1);
            }}
            aria-label={`Remove ${COLLECTION_LABELS[collection]} filter`}
            className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-3 py-1 text-label-sm text-light-on-primary-container"
          >
            <span>{COLLECTION_LABELS[collection]}</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {filters.categories.map((slug) => (
          <button
            key={slug}
            type="button"
            onClick={() => handleToggleCategory(slug)}
            aria-label={`Remove ${getCategoryLabel(slug)} category filter`}
            className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-3 py-1 text-label-sm text-light-on-primary-container"
          >
            <span>{getCategoryLabel(slug)}</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ))}

        {(filters.minPrice !== "" || filters.maxPrice !== "") && (
          <button
            type="button"
            onClick={() => {
              setFilters((prev) => ({ ...prev, minPrice: "", maxPrice: "" }));
              setCurrentPage(1);
            }}
            aria-label="Remove price range filter"
            className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-3 py-1 text-label-sm tabular-nums text-light-on-primary-container"
          >
            <span>
              ${filters.minPrice || "0"} – ${filters.maxPrice || "Any"}
            </span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {filters.rating !== "all" && (
          <button
            type="button"
            onClick={() => handleRatingChange("all")}
            aria-label="Remove rating filter"
            className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-3 py-1 text-label-sm text-light-on-primary-container"
          >
            <span>{filters.rating}★ &amp; up</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {filters.inStockOnly && (
          <button
            type="button"
            onClick={() => {
              setFilters((prev) => ({ ...prev, inStockOnly: false }));
              setCurrentPage(1);
            }}
            aria-label="Remove in stock filter"
            className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-3 py-1 text-label-sm text-light-on-primary-container"
          >
            <span>In Stock Only</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {filters.discount20Plus && (
          <button
            type="button"
            onClick={() => {
              setFilters((prev) => ({ ...prev, discount20Plus: false }));
              setCurrentPage(1);
            }}
            aria-label="Remove 20% off or more filter"
            className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-3 py-1 text-label-sm text-light-on-primary-container"
          >
            <span>20% OFF+</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {query.trim() && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCurrentPage(1);
            }}
            aria-label="Remove search filter"
            className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-3 py-1 text-label-sm text-light-on-primary-container"
          >
            <span>&ldquo;{query.trim()}&rdquo;</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {hasAnyFilterOrQuery && (
          <button
            type="button"
            onClick={resetAll}
            className="px-2 py-1 text-label-md font-semibold text-electric-blue hover:opacity-80"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Main Split: Sidebar + Grid */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Desktop Filter Sidebar */}
        <aside
          aria-label="Product Filters"
          className="hidden rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 lg:sticky lg:top-24 lg:col-span-3 lg:block"
        >
          <div className="mb-5 flex items-center justify-between border-b border-light-outline-variant pb-3">
            <h2 className="text-title-md font-semibold text-deep-charcoal">
              Filters
            </h2>
            <button
              type="button"
              onClick={resetAll}
              disabled={!hasAnyFilterOrQuery}
              className="text-label-md font-medium text-electric-blue transition-opacity duration-150 ease-out hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reset
            </button>
          </div>

          <FilterControls
            filters={filters}
            categoryCounts={categoryCounts}
            onToggleCategory={handleToggleCategory}
            onChangeMinPrice={(value) => {
              setFilters((prev) => ({ ...prev, minPrice: value }));
              setCurrentPage(1);
            }}
            onChangeMaxPrice={(value) => {
              setFilters((prev) => ({ ...prev, maxPrice: value }));
              setCurrentPage(1);
            }}
            onApplyPricePreset={handlePricePreset}
            onChangeRating={handleRatingChange}
            onToggleInStock={() => {
              setFilters((prev) => ({ ...prev, inStockOnly: !prev.inStockOnly }));
              setCurrentPage(1);
            }}
            onToggleDiscount20={() => {
              setFilters((prev) => ({
                ...prev,
                discount20Plus: !prev.discount20Plus,
              }));
              setCurrentPage(1);
            }}
          />
        </aside>

        {/* Results Area */}
        <div className="space-y-8 lg:col-span-9">
          {isLoading ? (
            <LoadingState label="Loading products..." />
          ) : errorMessage ? (
            <ErrorState
              title="Unable to load products"
              message={errorMessage}
              onRetry={() => {
                setIsLoading(true);
                setErrorMessage(null);
                setReloadKey((k) => k + 1);
              }}
            />
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-6 py-16 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-on-surface-variant">
                <SearchX className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-title-lg font-semibold text-deep-charcoal">
                No matching products
              </h2>
              <p className="mt-1.5 max-w-sm text-body-md text-light-on-surface-variant">
                No items matched your current search or filters. Try adjusting price
                limits or clearing some selections.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-6 inline-flex items-center justify-center rounded-full bg-electric-blue px-6 py-2.5 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
              >
                Clear All Filters
              </button>
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  layout="list"
                  inStock={product.inStock}
                  description={product.description}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  inStock={product.inStock}
                />
              ))}
            </div>
          )}

          {/* Server-Driven Pagination */}
          {!isLoading && !errorMessage && pagination.totalItems > 0 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between border-t border-light-outline-variant pt-6"
            >
              <button
                type="button"
                disabled={pagination.currentPage <= 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 text-label-md font-medium text-deep-charcoal transition-colors duration-150 ease-out hover:border-deep-charcoal disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-1.5 tabular-nums">
                {Array.from({ length: pagination.totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  const active = pageNum === pagination.currentPage;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      aria-label={`Page ${pageNum}`}
                      onClick={() => {
                        setCurrentPage(pageNum);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={
                        active
                          ? "inline-flex h-9 w-9 items-center justify-center rounded-[8px] bg-electric-blue text-label-md font-semibold text-light-on-primary"
                          : "inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest text-label-md font-medium text-deep-charcoal transition-colors duration-150 ease-out hover:border-deep-charcoal"
                      }
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={pagination.currentPage >= pagination.totalPages}
                onClick={() => {
                  setCurrentPage((p) => Math.min(pagination.totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 text-label-md font-medium text-deep-charcoal transition-colors duration-150 ease-out hover:border-deep-charcoal disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* Mobile Slide-In Filter Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            id="mobile-filter-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Product filters"
            className="fixed inset-0 z-50 flex justify-end lg:hidden"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-surface-dark/50"
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
              className="relative flex h-full w-80 max-w-full flex-col justify-between bg-light-surface-container-lowest shadow-[0_16px_48px_rgba(20,21,24,0.2)]"
            >
              <div className="flex items-center justify-between border-b border-light-outline-variant px-5 py-4">
                <h2 className="text-title-lg font-semibold text-deep-charcoal">
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close filters"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-deep-charcoal hover:bg-light-surface-container-low"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5">
                <FilterControls
                  filters={filters}
                  categoryCounts={categoryCounts}
                  onToggleCategory={handleToggleCategory}
                  onChangeMinPrice={(value) => {
                    setFilters((prev) => ({ ...prev, minPrice: value }));
                    setCurrentPage(1);
                  }}
                  onChangeMaxPrice={(value) => {
                    setFilters((prev) => ({ ...prev, maxPrice: value }));
                    setCurrentPage(1);
                  }}
                  onApplyPricePreset={handlePricePreset}
                  onChangeRating={handleRatingChange}
                  onToggleInStock={() => {
                    setFilters((prev) => ({
                      ...prev,
                      inStockOnly: !prev.inStockOnly,
                    }));
                    setCurrentPage(1);
                  }}
                  onToggleDiscount20={() => {
                    setFilters((prev) => ({
                      ...prev,
                      discount20Plus: !prev.discount20Plus,
                    }));
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-light-outline-variant bg-light-surface-container-lowest px-5 py-4">
                <button
                  type="button"
                  onClick={resetAll}
                  className="rounded-full border border-light-outline-variant py-2.5 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full bg-electric-blue py-2.5 text-label-md font-semibold text-light-on-primary hover:opacity-90"
                >
                  Show {pagination.totalItems}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
