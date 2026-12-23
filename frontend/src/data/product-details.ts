import { CATALOGUE_PRODUCTS, type CatalogueProduct } from "./catalogue";

export interface ProductGalleryImage {
  url: string;
  alt: string;
  fit: "contain" | "cover";
}

export interface ProductSpecItem {
  label: string;
  value: string;
}

export interface ProductReviewItem {
  id: string;
  author: string;
  date: string;
  rating: number;
  comment: string;
}

export interface ProductDetail extends CatalogueProduct {
  brandLabel: string;
  fullTitle: string;
  longDescription: string;
  sku: string;
  stockCount: number;
  gallery: ProductGalleryImage[];
  colors: string[];
  sizes?: string[];
  sizeLabel?: string;
  keySpecs: ProductSpecItem[];
  specifications: ProductSpecItem[];
  reviews: ProductReviewItem[];
}

interface ProductDetailOverride {
  brandLabel: string;
  fullTitle: string;
  longDescription: string;
  sku: string;
  stockCount: number;
  colors: string[];
  sizes?: string[];
  sizeLabel?: string;
  extraImages?: ProductGalleryImage[];
  keySpecs: ProductSpecItem[];
  specifications: ProductSpecItem[];
  reviews: ProductReviewItem[];
}

const DEFAULT_AUDIO_REVIEWS: ProductReviewItem[] = [
  {
    id: "r1",
    author: "Elena M.",
    date: "Dec 18, 2026",
    rating: 5,
    comment:
      "Noise cancellation on transatlantic flights is unmatched. Comfortable enough for an 8-hour workday.",
  },
  {
    id: "r2",
    author: "Marcus T.",
    date: "Dec 10, 2026",
    rating: 5,
    comment:
      "Multipoint switching between my laptop and phone works instantaneously. Crisp bass and neutral mids.",
  },
  {
    id: "r3",
    author: "Priya K.",
    date: "Nov 29, 2026",
    rating: 5,
    comment:
      "Minimalist matte finish feels truly premium, and USB-C fast charging gives hours of playback in minutes.",
  },
];

const OVERRIDES: Record<string, ProductDetailOverride> = {
  "acoustic-studio-xm5": {
    brandLabel: "ShopSphere Audio",
    fullTitle: "Acoustic Studio XM5 Wireless Headphones",
    longDescription:
      "Engineered with eight-microphone adaptive noise cancellation, 30-hour battery life, and ultra-soft vegan leather ear cushions for all-day studio clarity.",
    sku: "SS-AUD-XM5-01",
    stockCount: 12,
    colors: ["Matte Charcoal", "Warm Ivory", "Midnight Blue"],
    extraImages: [
      {
        url: "/images/hero_lifestyle.png",
        alt: "Studio headphones paired with laptop on travertine desk",
        fit: "cover",
      },
      {
        url: "/images/prod_earbuds.png",
        alt: "Companion Studio AirBuds Pro 2 wireless earbuds",
        fit: "contain",
      },
      {
        url: "/images/prod_backpack.png",
        alt: "Travel carry pairing with Nomad Commuter Pack",
        fit: "contain",
      },
    ],
    keySpecs: [
      { label: "Battery Life", value: "Up to 30 Hours" },
      { label: "Connectivity", value: "Bluetooth 5.3 Multipoint" },
      { label: "Weight", value: "250 g" },
      { label: "Warranty", value: "2-Year International" },
    ],
    specifications: [
      { label: "Driver Size", value: "40 mm Custom Dynamic" },
      { label: "Noise Cancellation", value: "Adaptive 8-Mic Hybrid ANC" },
      { label: "Charging", value: "USB-C Fast Charge (3 min → 3 hrs)" },
      { label: "Frequency Response", value: "4 Hz – 40,000 Hz" },
      { label: "In the Box", value: "Headphones, Hard Case, USB-C & 3.5 mm Cable" },
      { label: "Warranty", value: "2-Year International Limited" },
    ],
    reviews: DEFAULT_AUDIO_REVIEWS,
  },
  "studio-airbuds-pro-2": {
    brandLabel: "ShopSphere Audio",
    fullTitle: "Studio AirBuds Pro 2 Wireless Earbuds",
    longDescription:
      "Featherweight in-ear monitors with adaptive transparency, spatial audio tracking, and a MagSafe-compatible charging case built for daily commuting.",
    sku: "SS-AUD-ABP-02",
    stockCount: 18,
    colors: ["Porcelain White", "Graphite", "Sandstone"],
    extraImages: [
      {
        url: "/images/prod_headphones.png",
        alt: "Over-ear acoustic companion headphones",
        fit: "contain",
      },
      {
        url: "/images/hero_lifestyle.png",
        alt: "Desk setup featuring wireless audio hardware",
        fit: "cover",
      },
      {
        url: "/images/prod_watch.png",
        alt: "Paired smartwatch ecosystem",
        fit: "contain",
      },
    ],
    keySpecs: [
      { label: "Battery Life", value: "6 hrs / 30 hrs w/ Case" },
      { label: "Water Resistance", value: "IPX4 Sweat & Splash" },
      { label: "Connectivity", value: "Bluetooth 5.3 LE Audio" },
      { label: "Warranty", value: "1-Year International" },
    ],
    specifications: [
      { label: "Ear Tip Sizes", value: "XS, S, M, L Silicone Included" },
      { label: "Active Noise Control", value: "Adaptive ANC + Transparency Mode" },
      { label: "Case Charging", value: "USB-C & Qi Wireless" },
      { label: "Single Earbud Weight", value: "5.3 g" },
      { label: "Microphones", value: "Dual Beamforming + Inward Mic" },
    ],
    reviews: [
      {
        id: "ab1",
        author: "Hannah L.",
        date: "Dec 19, 2026",
        rating: 5,
        comment:
          "Remarkably comfortable fit and the transparency mode sounds completely natural on busy city streets.",
      },
      {
        id: "ab2",
        author: "David R.",
        date: "Dec 08, 2026",
        rating: 5,
        comment:
          "Call clarity is crisp even in windy weather. Case slips easily into a coin pocket.",
      },
      {
        id: "ab3",
        author: "Sophia N.",
        date: "Nov 22, 2026",
        rating: 4,
        comment:
          "Balanced tuning right out of the box and pairs instantly across all my devices.",
      },
    ],
  },
  "court-classic-leather-07": {
    brandLabel: "ShopSphere Atelier",
    fullTitle: "Court Classic Leather '07 Sneaker",
    longDescription:
      "Clean full-grain white leather low-top engineered with perforated breathability, stitched cupsole construction, and understated heel branding.",
    sku: "SS-FSH-CCL-07",
    stockCount: 9,
    colors: ["Optic White", "Chalk Ivory", "Triple Black"],
    sizes: ["US 7", "US 8", "US 9", "US 10", "US 11", "US 12"],
    sizeLabel: "Size",
    extraImages: [
      {
        url: "/images/cat_fashion.png",
        alt: "Monochrome black knit and leather alternative silhouette",
        fit: "contain",
      },
      {
        url: "/images/prod_backpack.png",
        alt: "Minimalist everyday styling pairing",
        fit: "contain",
      },
      {
        url: "/images/promo_bags.png",
        alt: "Seasonal international packaging",
        fit: "cover",
      },
    ],
    keySpecs: [
      { label: "Upper", value: "Full-Grain Calf Leather" },
      { label: "Sole", value: "Stitched Natural Rubber" },
      { label: "Lining", value: "Breathable Cotton Twill" },
      { label: "Returns", value: "30-Day Free Exchange" },
    ],
    specifications: [
      { label: "Construction", value: "Reinforced Cupsole" },
      { label: "Fit", value: "True to Size (Regular Width)" },
      { label: "Insole", value: "Dual-Density Memory Foam" },
      { label: "Care", value: "Wipe with Damp Microfiber Cloth" },
      { label: "Origin", value: "Crafted in Portugal" },
    ],
    reviews: [
      {
        id: "cc1",
        author: "Liam W.",
        date: "Dec 14, 2026",
        rating: 5,
        comment:
          "Pairs effortlessly with tailored trousers or denim. Zero break-in discomfort on day one.",
      },
      {
        id: "cc2",
        author: "Amara B.",
        date: "Dec 01, 2026",
        rating: 5,
        comment:
          "Substantial leather feel without being heavy. Cleanest minimalist sneaker at this price.",
      },
      {
        id: "cc3",
        author: "Kenji S.",
        date: "Nov 18, 2026",
        rating: 4,
        comment:
          "True to size and super neat stitching around the toe box.",
      },
    ],
  },
  "apex-chrono-watch-7": {
    brandLabel: "ShopSphere Horology",
    fullTitle: "Apex Chrono Watch 7",
    longDescription:
      "Brushed titanium-grade smartwatch blending analog chronograph poise with continuous health sensing, dual-band GPS, and multi-day endurance.",
    sku: "SS-WRB-ACW-07",
    stockCount: 7,
    colors: ["Obsidian Black", "Brushed Titanium", "Champagne Gold"],
    sizes: ["41 mm", "45 mm"],
    sizeLabel: "Case Size",
    extraImages: [
      {
        url: "/images/prod_earbuds.png",
        alt: "Audio companion earbuds",
        fit: "contain",
      },
      {
        url: "/images/prod_phone.png",
        alt: "Smartphone companion pairing",
        fit: "contain",
      },
      {
        url: "/images/hero_lifestyle.png",
        alt: "Everyday workspace setup",
        fit: "cover",
      },
    ],
    keySpecs: [
      { label: "Display", value: "Sapphire OLED Always-On" },
      { label: "Battery Life", value: "Up to 7 Days" },
      { label: "Water Rating", value: "5 ATM Swimproof" },
      { label: "Warranty", value: "2-Year International" },
    ],
    specifications: [
      { label: "Case Material", value: "DLC Anodized Aluminum / Titanium" },
      { label: "Strap Width", value: "22 mm Quick-Release" },
      { label: "Sensors", value: "Heart Rate, SpO₂, Barometer, Dual GPS" },
      { label: "Compatibility", value: "iOS 16+ and Android 11+" },
      { label: "Charging", value: "Magnetic Fast Puck" },
    ],
    reviews: [
      {
        id: "aw1",
        author: "Mei-Ling C.",
        date: "Dec 16, 2026",
        rating: 5,
        comment:
          "Finally a smartwatch understated enough for formal dinners while tracking my morning runs accurately.",
      },
      {
        id: "aw2",
        author: "Omar F.",
        date: "Dec 04, 2026",
        rating: 5,
        comment:
          "Six full days of battery even with always-on display enabled during the workday.",
      },
      {
        id: "aw3",
        author: "Claire D.",
        date: "Nov 25, 2026",
        rating: 4,
        comment:
          "Sapphire glass has resisted every desk knock so far. Strap swap takes seconds.",
      },
    ],
  },
  "pro-court-leather-ball": {
    brandLabel: "ShopSphere Athletics",
    fullTitle: "Pro Court Leather Basketball",
    longDescription:
      "Official-size composite pebble leather game ball engineered with deep micro-channels and consistent air retention for indoor hardwood courts.",
    sku: "SS-SPT-PCB-07",
    stockCount: 0,
    colors: ["Heritage Tan", "Classic Amber"],
    sizes: ["Size 7 (29.5 in)", "Size 6 (28.5 in)"],
    sizeLabel: "Size",
    keySpecs: [
      { label: "Surface", value: "Composite Pebble Leather" },
      { label: "Play Type", value: "Indoor Hardwood" },
      { label: "Bladder", value: "Butyl Pressure-Lock" },
      { label: "Status", value: "Restocking Soon" },
    ],
    specifications: [
      { label: "Panel Count", value: "8-Panel Precision Molded" },
      { label: "Channel Depth", value: "Deep Pebbled Seam" },
      { label: "Weight (Size 7)", value: "600 – 650 g" },
      { label: "Inflation", value: "7 – 9 PSI Recommended" },
    ],
    reviews: [
      {
        id: "bb1",
        author: "Jordan P.",
        date: "Nov 20, 2026",
        rating: 5,
        comment:
          "Incredible grip right out of the box once slightly broken in on a clean indoor court.",
      },
      {
        id: "bb2",
        author: "Lucas V.",
        date: "Nov 05, 2026",
        rating: 4,
        comment:
          "True bounce and holds air pressure week after week. Waiting on restock for a second one.",
      },
      {
        id: "bb3",
        author: "Nadia H.",
        date: "Oct 28, 2026",
        rating: 4,
        comment:
          "Great weight and classic pebbled finish.",
      },
    ],
  },
};

function buildDefaultGallery(product: CatalogueProduct): ProductGalleryImage[] {
  const pool: ProductGalleryImage[] = [
    { url: product.imageUrl, alt: product.imageAlt, fit: "contain" },
    {
      url: "/images/hero_lifestyle.png",
      alt: "ShopSphere editorial workspace lifestyle view",
      fit: "cover",
    },
    {
      url: "/images/promo_bags.png",
      alt: "ShopSphere signature international packaging",
      fit: "cover",
    },
    {
      url:
        product.categorySlug === "electronics"
          ? "/images/prod_headphones.png"
          : "/images/prod_backpack.png",
      alt: "Complementary ShopSphere studio item",
      fit: "contain",
    },
  ];
  return pool;
}

function buildDefaultOverride(product: CatalogueProduct): ProductDetailOverride {
  const isWearable = product.categorySlug === "fashion";
  const isBag = product.id.includes("pack") || product.id.includes("tote");

  return {
    brandLabel: `ShopSphere ${product.category}`,
    fullTitle: product.name,
    longDescription: product.description,
    sku: `SS-${product.categorySlug.slice(0, 3).toUpperCase()}-${product.recommendedRank.toString().padStart(3, "0")}`,
    stockCount: product.inStock ? 10 : 0,
    colors:
      product.categorySlug === "beauty"
        ? ["Classic Ruby & Amber", "Rosewood & Gold"]
        : ["Matte Charcoal", "Warm Ivory", "Slate Blue"],
    sizes: isWearable
      ? ["US 7", "US 8", "US 9", "US 10", "US 11"]
      : isBag
        ? ["Compact 16L", "Everyday 24L"]
        : undefined,
    sizeLabel: isWearable ? "Size" : isBag ? "Capacity" : undefined,
    keySpecs: [
      { label: "Category", value: product.category },
      { label: "Shipping", value: "Free Over $75" },
      { label: "Returns", value: "30-Day Window" },
      { label: "Warranty", value: "1-Year International" },
    ],
    specifications: [
      { label: "Product Line", value: `ShopSphere ${product.category}` },
      { label: "Edition", value: product.isNew ? "New Arrival" : "Core Collection" },
      { label: "Packaging", value: "FSC-Certified Protective Box" },
      { label: "Dispatch", value: "24–48 Business Hours" },
      { label: "Support", value: "24/7 International Care" },
    ],
    reviews: [
      {
        id: `${product.id}-r1`,
        author: "Daniel O.",
        date: "Dec 15, 2026",
        rating: 5,
        comment:
          "Understated design, solid materials, and fast international delivery with clean packaging.",
      },
      {
        id: `${product.id}-r2`,
        author: "Sofia M.",
        date: "Dec 02, 2026",
        rating: 5,
        comment:
          "Exactly as pictured in the studio photos. Immediately became part of my daily setup.",
      },
      {
        id: `${product.id}-r3`,
        author: "Ethan R.",
        date: "Nov 19, 2026",
        rating: 4,
        comment:
          "Strong value for the finish quality and responsive support from the ShopSphere team.",
      },
    ],
  };
}

export function getProductDetailBySlug(slug: string): ProductDetail | null {
  const base = CATALOGUE_PRODUCTS.find((item) => item.slug === slug);
  if (!base) return null;

  const override = OVERRIDES[base.id] ?? buildDefaultOverride(base);
  const gallery: ProductGalleryImage[] = [
    { url: base.imageUrl, alt: base.imageAlt, fit: "contain" },
    ...(override.extraImages ?? buildDefaultGallery(base).slice(1)),
  ];

  return {
    ...base,
    brandLabel: override.brandLabel,
    fullTitle: override.fullTitle,
    longDescription: override.longDescription,
    sku: override.sku,
    stockCount: base.inStock ? override.stockCount : 0,
    gallery,
    colors: override.colors,
    sizes: override.sizes,
    sizeLabel: override.sizeLabel,
    keySpecs: override.keySpecs,
    specifications: override.specifications,
    reviews: override.reviews,
  };
}

export function getAllProductSlugs(): string[] {
  return CATALOGUE_PRODUCTS.map((item) => item.slug);
}

export function getRelatedProducts(current: CatalogueProduct, limit = 4): CatalogueProduct[] {
  const sameCategory = CATALOGUE_PRODUCTS.filter(
    (item) => item.id !== current.id && item.categorySlug === current.categorySlug,
  );
  const others = CATALOGUE_PRODUCTS.filter(
    (item) => item.id !== current.id && item.categorySlug !== current.categorySlug,
  );
  return [...sameCategory, ...others].slice(0, limit);
}
