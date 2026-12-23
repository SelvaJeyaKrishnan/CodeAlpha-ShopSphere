import {
  ALL_HOMEPAGE_PRODUCTS,
  HOMEPAGE_CATEGORIES,
  type HomepageProduct,
} from "@/data/homepage";

export interface CatalogueProduct extends HomepageProduct {
  categorySlug: string;
  description: string;
  inStock: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  recommendedRank: number;
}

export type SortOption =
  | "recommended"
  | "price-asc"
  | "price-desc"
  | "rating"
  | "discount";

export type RatingFilter = "all" | "4.5" | "4.0";

export type CollectionFilter = "all" | "deals" | "trending" | "bestsellers" | "new";

const CATEGORY_SLUG_BY_NAME: Record<string, string> = {
  Electronics: "electronics",
  Fashion: "fashion",
  "Home & Living": "home",
  Beauty: "beauty",
  Sports: "sports",
  Accessories: "accessories",
};

const PRODUCT_METADATA: Record<
  string,
  {
    description: string;
    inStock: boolean;
    isTrending?: boolean;
    isBestSeller?: boolean;
    isNew?: boolean;
    recommendedRank: number;
  }
> = {
  "acoustic-studio-xm5": {
    description:
      "Flagship over-ear active noise-cancelling headphones with plush acoustic ear cushions and 30-hour battery life.",
    inStock: true,
    isBestSeller: true,
    recommendedRank: 1,
  },
  "studio-airbuds-pro-2": {
    description:
      "Compact wireless earbuds tuned for balanced studio clarity with adaptive transparency and wireless charging case.",
    inStock: true,
    isTrending: true,
    recommendedRank: 2,
  },
  "court-classic-leather-07": {
    description:
      "Low-profile full-grain white leather sneaker with cushioned midsole and timeless architectural silhouette.",
    inStock: true,
    isTrending: true,
    recommendedRank: 3,
  },
  "apex-chrono-watch-7": {
    description:
      "Brushed anodized smartwatch pairing precision health telemetry with minimalist chronograph dials.",
    inStock: true,
    isTrending: true,
    recommendedRank: 4,
  },
  "titanium-flagship-16": {
    description:
      "Grade-5 titanium 5G smartphone featuring pro triple-lens optics and all-day adaptive display efficiency.",
    inStock: true,
    isBestSeller: true,
    recommendedRank: 5,
  },
  "nomad-commuter-pack": {
    description:
      "Weather-resistant matte black daily backpack with padded 16-inch laptop sleeve and structured carry handle.",
    inStock: true,
    isBestSeller: true,
    recommendedRank: 6,
  },
  "nextgen-pro-console-slim": {
    description:
      "Ultra-fast 4K gaming console in a streamlined chassis bundled with wireless haptic controller.",
    inStock: true,
    isTrending: true,
    recommendedRank: 7,
  },
  "cinema-oled-evo-55": {
    description:
      "55-inch self-lit 4K OLED television delivering reference-grade contrast, cinema HDR, and razor-thin bezels.",
    inStock: true,
    isBestSeller: true,
    recommendedRank: 8,
  },
  "studio-ultrabook-14": {
    description:
      "CNC-machined aluminum ultrabook engineered for quiet all-day creative work and crisp color accuracy.",
    inStock: true,
    isNew: true,
    recommendedRank: 9,
  },
  "atelier-cognac-tote": {
    description:
      "Structured cognac leather tote crafted with reinforced stitching, magnetic closure, and organized interior pockets.",
    inStock: true,
    isNew: true,
    recommendedRank: 10,
  },
  "nordic-lounge-armchair": {
    description:
      "Modern charcoal upholstered accent armchair supported by tapered solid walnut legs for calm living spaces.",
    inStock: true,
    isNew: true,
    recommendedRank: 11,
  },
  "botanical-serum-lip-edit": {
    description:
      "Curated skincare and colour duo pairing a nourishing amber-glass serum with satin matte lipstick.",
    inStock: true,
    isNew: true,
    recommendedRank: 12,
  },
};

const EXTRA_CANONICAL_PRODUCTS: CatalogueProduct[] = [
  {
    id: "velocity-knit-runner",
    slug: "velocity-knit-runner",
    name: "Velocity Knit Runner",
    shortName: "Knit Runner",
    category: "Fashion",
    categorySlug: "fashion",
    price: 140,
    originalPrice: 165,
    discountPercent: 15,
    badgeLabel: "15% OFF",
    badgeVariant: "trending",
    rating: 4.8,
    reviewCountLabel: "980 reviews",
    imageUrl: "/images/cat_fashion.png",
    imageAlt: "Black leather and knit designer sneaker",
    href: "/product/velocity-knit-runner",
    description:
      "Breathable engineered knit sneaker in monochrome black with tonal leather overlays for city commuting.",
    inStock: true,
    isTrending: true,
    isBestSeller: false,
    isNew: false,
    recommendedRank: 13,
  },
  {
    id: "pro-court-leather-ball",
    slug: "pro-court-leather-ball",
    name: "Pro Court Leather Basketball",
    shortName: "Pro Court Ball",
    category: "Sports",
    categorySlug: "sports",
    price: 68,
    badgeLabel: "NEW",
    badgeVariant: "new",
    rating: 4.4,
    reviewCountLabel: "320 reviews",
    imageUrl: "/images/cat_sports.png",
    imageAlt: "Classic textured leather basketball",
    href: "/product/pro-court-leather-ball",
    description:
      "Official-size composite pebble leather basketball designed for consistent grip on indoor hardwood courts.",
    inStock: false,
    isTrending: false,
    isBestSeller: false,
    isNew: true,
    recommendedRank: 14,
  },
];

export const CATALOGUE_CATEGORIES = HOMEPAGE_CATEGORIES.map((category) => ({
  slug: category.slug,
  name: category.name,
}));

export const CATALOGUE_PRODUCTS: CatalogueProduct[] = [
  ...ALL_HOMEPAGE_PRODUCTS.map((product): CatalogueProduct => {
    const meta = PRODUCT_METADATA[product.id];
    return {
      ...product,
      categorySlug: CATEGORY_SLUG_BY_NAME[product.category] ?? "electronics",
      description: meta?.description ?? "Curated international ShopSphere essential.",
      inStock: meta?.inStock ?? true,
      isTrending: meta?.isTrending ?? false,
      isBestSeller: meta?.isBestSeller ?? false,
      isNew: meta?.isNew ?? false,
      recommendedRank: meta?.recommendedRank ?? 99,
    };
  }),
  ...EXTRA_CANONICAL_PRODUCTS,
];

export const CATALOGUE_PRICE_BOUNDS = {
  min: 0,
  max: 1600,
} as const;

export const PRICE_PRESETS = [
  { label: "Under $150", min: "", max: "150" },
  { label: "$150 – $500", min: "150", max: "500" },
  { label: "$500+", min: "500", max: "" },
] as const;

export const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "recommended", label: "Sort: Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
  { value: "discount", label: "Biggest Discount" },
];

export const PRODUCTS_PER_PAGE = 9;
