export type ProductBadgeVariant = "trending" | "bestseller" | "new";

export interface HomepageCategory {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  imageAlt: string;
  href: string;
}

export interface HomepageProduct {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  badgeLabel: string;
  badgeVariant: ProductBadgeVariant;
  rating: number;
  reviewCountLabel: string;
  imageUrl: string;
  imageAlt: string;
  href: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  headlinePrimary: string;
  headlineAccent: string;
  description: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  imageUrl: string;
  imageAlt: string;
}

export interface CustomerTestimonial {
  id: string;
  quote: string;
  author: string;
  location: string;
  productPurchased: string;
  rating: number;
}

export interface BrandAdvantage {
  id: string;
  title: string;
  description: string;
  icon: "shield" | "truck" | "refresh" | "headphones";
}

export interface NavItem {
  label: string;
  href: string;
  hasChevron?: boolean;
  isActive?: boolean;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", isActive: true },
  { label: "Shop", href: "/shop", hasChevron: true },
  { label: "Categories", href: "/#categories", hasChevron: true },
  { label: "New Arrivals", href: "/#new-arrivals" },
  { label: "Deals", href: "/#deals" },
];

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "premium-collection",
    eyebrow: "Premium Collection",
    headlinePrimary: "Discover More.",
    headlineAccent: "Live Better.",
    description:
      "Explore curated electronics, tailored fashion, and modern living essentials from leading international makers.",
    primaryCtaLabel: "Explore Collection",
    primaryCtaHref: "/shop",
    secondaryCtaLabel: "Discover What's New",
    secondaryCtaHref: "#new-arrivals",
    imageUrl: "/images/hero_lifestyle.png",
    imageAlt:
      "Matte black studio headphones beside an open sleek laptop on a warm travertine stone surface",
  },
  {
    id: "seasonal-edit",
    eyebrow: "Seasonal Edit",
    headlinePrimary: "Refined Essentials.",
    headlineAccent: "Up to 70% Off.",
    description:
      "Limited-time markdowns across flagship audio, titanium wearables, and modern travel gear with free shipping over $75.",
    primaryCtaLabel: "Shop Deals",
    primaryCtaHref: "#deals",
    secondaryCtaLabel: "Browse Best Sellers",
    secondaryCtaHref: "#best-sellers",
    imageUrl: "/images/promo_bags.png",
    imageAlt: "Luxury matte black and champagne gold seasonal shopping bags",
  },
  {
    id: "studio-audio",
    eyebrow: "Featured Makers",
    headlinePrimary: "Precision Craft.",
    headlineAccent: "Everyday Form.",
    description:
      "Thoughtfully designed acoustic hardware, OLED displays, and everyday carry built to last beyond seasonal trends.",
    primaryCtaLabel: "View Trending",
    primaryCtaHref: "#trending",
    secondaryCtaLabel: "Explore Categories",
    secondaryCtaHref: "#categories",
    imageUrl: "/images/prod_headphones.png",
    imageAlt: "Acoustic Studio XM5 over-ear headphones",
  },
];

export const HOMEPAGE_CATEGORIES: HomepageCategory[] = [
  {
    id: "electronics",
    name: "Electronics",
    slug: "electronics",
    imageUrl: "/images/cat_electronics.png",
    imageAlt: "Minimalist aluminum ultrabook laptop",
    href: "/shop?category=electronics",
  },
  {
    id: "fashion",
    name: "Fashion",
    slug: "fashion",
    imageUrl: "/images/cat_fashion.png",
    imageAlt: "Black leather and knit designer sneaker",
    href: "/shop?category=fashion",
  },
  {
    id: "home",
    name: "Home & Living",
    slug: "home",
    imageUrl: "/images/cat_home.png",
    imageAlt: "Modern charcoal upholstered accent armchair",
    href: "/shop?category=home",
  },
  {
    id: "beauty",
    name: "Beauty",
    slug: "beauty",
    imageUrl: "/images/cat_beauty.png",
    imageAlt: "Luxury lipstick and amber glass skincare serum",
    href: "/shop?category=beauty",
  },
  {
    id: "sports",
    name: "Sports",
    slug: "sports",
    imageUrl: "/images/cat_sports.png",
    imageAlt: "Classic textured leather basketball",
    href: "/shop?category=sports",
  },
  {
    id: "accessories",
    name: "Accessories",
    slug: "accessories",
    imageUrl: "/images/cat_accessories.png",
    imageAlt: "Structured cognac leather tote handbag",
    href: "/shop?category=accessories",
  },
];

export const TRENDING_PRODUCTS: HomepageProduct[] = [
  {
    id: "studio-airbuds-pro-2",
    slug: "studio-airbuds-pro-2",
    name: "Studio AirBuds Pro 2",
    shortName: "AirBuds Pro 2",
    category: "Electronics",
    price: 199,
    originalPrice: 279,
    discountPercent: 28,
    badgeLabel: "28% OFF",
    badgeVariant: "trending",
    rating: 4.8,
    reviewCountLabel: "12.5k reviews",
    imageUrl: "/images/prod_earbuds.png",
    imageAlt: "Studio AirBuds Pro 2 wireless earbuds",
    href: "/product/studio-airbuds-pro-2",
  },
  {
    id: "apex-chrono-watch-7",
    slug: "apex-chrono-watch-7",
    name: "Apex Chrono Watch 7",
    shortName: "Chrono Watch 7",
    category: "Electronics",
    price: 249,
    originalPrice: 369,
    discountPercent: 32,
    badgeLabel: "32% OFF",
    badgeVariant: "trending",
    rating: 4.7,
    reviewCountLabel: "8.9k reviews",
    imageUrl: "/images/prod_watch.png",
    imageAlt: "Apex Chrono Watch 7 smartwatch",
    href: "/product/apex-chrono-watch-7",
  },
  {
    id: "court-classic-leather-07",
    slug: "court-classic-leather-07",
    name: "Court Classic Leather '07",
    shortName: "Court Classic '07",
    category: "Fashion",
    price: 89,
    originalPrice: 149,
    discountPercent: 40,
    badgeLabel: "40% OFF",
    badgeVariant: "trending",
    rating: 4.6,
    reviewCountLabel: "7.2k reviews",
    imageUrl: "/images/prod_sneaker.png",
    imageAlt: "Court Classic Leather '07 white sneaker",
    href: "/product/court-classic-leather-07",
  },
  {
    id: "nextgen-pro-console-slim",
    slug: "nextgen-pro-console-slim",
    name: "NextGen Pro Console Slim",
    shortName: "Console Slim",
    category: "Electronics",
    price: 449,
    originalPrice: 559,
    discountPercent: 20,
    badgeLabel: "20% OFF",
    badgeVariant: "trending",
    rating: 4.8,
    reviewCountLabel: "6.1k reviews",
    imageUrl: "/images/prod_console.png",
    imageAlt: "NextGen Pro Console Slim gaming system",
    href: "/product/nextgen-pro-console-slim",
  },
];

export const BEST_SELLERS: HomepageProduct[] = [
  {
    id: "acoustic-studio-xm5",
    slug: "acoustic-studio-xm5",
    name: "Acoustic Studio XM5",
    shortName: "Studio XM5",
    category: "Electronics",
    price: 279,
    originalPrice: 399,
    discountPercent: 30,
    badgeLabel: "30% OFF",
    badgeVariant: "bestseller",
    rating: 4.8,
    reviewCountLabel: "15.2k reviews",
    imageUrl: "/images/prod_headphones.png",
    imageAlt: "Acoustic Studio XM5 over-ear headphones",
    href: "/product/acoustic-studio-xm5",
  },
  {
    id: "titanium-flagship-16",
    slug: "titanium-flagship-16",
    name: "Titanium Flagship 16",
    shortName: "Flagship 16",
    category: "Electronics",
    price: 899,
    originalPrice: 999,
    discountPercent: 10,
    badgeLabel: "10% OFF",
    badgeVariant: "bestseller",
    rating: 4.7,
    reviewCountLabel: "22.4k reviews",
    imageUrl: "/images/prod_phone.png",
    imageAlt: "Titanium Flagship 16 smartphone",
    href: "/product/titanium-flagship-16",
  },
  {
    id: "cinema-oled-evo-55",
    slug: "cinema-oled-evo-55",
    name: 'Cinema OLED Evo 55"',
    shortName: 'OLED Evo 55"',
    category: "Electronics",
    price: 1299,
    originalPrice: 1599,
    discountPercent: 19,
    badgeLabel: "19% OFF",
    badgeVariant: "bestseller",
    rating: 4.8,
    reviewCountLabel: "8.5k reviews",
    imageUrl: "/images/prod_tv.png",
    imageAlt: "Cinema OLED Evo 55 inch television",
    href: "/product/cinema-oled-evo-55",
  },
  {
    id: "nomad-commuter-pack",
    slug: "nomad-commuter-pack",
    name: "Nomad Commuter Pack",
    shortName: "Nomad Pack",
    category: "Accessories",
    price: 78,
    originalPrice: 110,
    discountPercent: 29,
    badgeLabel: "29% OFF",
    badgeVariant: "bestseller",
    rating: 4.7,
    reviewCountLabel: "6.3k reviews",
    imageUrl: "/images/prod_backpack.png",
    imageAlt: "Nomad Commuter Backpack in matte black",
    href: "/product/nomad-commuter-pack",
  },
];

/*
 * New Arrivals leverages extracted canonical Stitch category photography so no
 * arbitrary external placeholder URLs are introduced.
 */
export const NEW_ARRIVALS: HomepageProduct[] = [
  {
    id: "studio-ultrabook-14",
    slug: "studio-ultrabook-14",
    name: "Studio Ultrabook 14",
    shortName: "Ultrabook 14",
    category: "Electronics",
    price: 1149,
    badgeLabel: "NEW",
    badgeVariant: "new",
    rating: 4.9,
    reviewCountLabel: "410 reviews",
    imageUrl: "/images/cat_electronics.png",
    imageAlt: "Minimalist aluminum ultrabook laptop",
    href: "/product/studio-ultrabook-14",
  },
  {
    id: "atelier-cognac-tote",
    slug: "atelier-cognac-tote",
    name: "Atelier Cognac Tote",
    shortName: "Cognac Tote",
    category: "Accessories",
    price: 225,
    badgeLabel: "NEW",
    badgeVariant: "new",
    rating: 4.8,
    reviewCountLabel: "290 reviews",
    imageUrl: "/images/cat_accessories.png",
    imageAlt: "Structured cognac leather tote handbag",
    href: "/product/atelier-cognac-tote",
  },
  {
    id: "nordic-lounge-armchair",
    slug: "nordic-lounge-armchair",
    name: "Nordic Lounge Armchair",
    shortName: "Lounge Chair",
    category: "Home & Living",
    price: 420,
    badgeLabel: "NEW",
    badgeVariant: "new",
    rating: 4.7,
    reviewCountLabel: "185 reviews",
    imageUrl: "/images/cat_home.png",
    imageAlt: "Modern charcoal upholstered accent armchair",
    href: "/product/nordic-lounge-armchair",
  },
  {
    id: "botanical-serum-lip-edit",
    slug: "botanical-serum-lip-edit",
    name: "Botanical Serum & Lip Edit",
    shortName: "Serum & Lip Edit",
    category: "Beauty",
    price: 94,
    badgeLabel: "NEW",
    badgeVariant: "new",
    rating: 4.9,
    reviewCountLabel: "530 reviews",
    imageUrl: "/images/cat_beauty.png",
    imageAlt: "Luxury lipstick and amber glass skincare serum",
    href: "/product/botanical-serum-lip-edit",
  },
];

export const ALL_HOMEPAGE_PRODUCTS: HomepageProduct[] = [
  ...TRENDING_PRODUCTS,
  ...BEST_SELLERS,
  ...NEW_ARRIVALS,
];

export const CUSTOMER_TESTIMONIALS: CustomerTestimonial[] = [
  {
    id: "rev-1",
    quote:
      "Fast international dispatch and the build quality on the Acoustic Studio XM5 exceeded expectations. Everything arrived cleanly packaged with zero fuss.",
    author: "Elena Rostova",
    location: "London, UK",
    productPurchased: "Acoustic Studio XM5",
    rating: 5,
  },
  {
    id: "rev-2",
    quote:
      "The curated selection makes finding understated everyday essentials effortless. My Nomad Commuter Pack has been on three work trips already.",
    author: "Daniel Okafor",
    location: "Toronto, Canada",
    productPurchased: "Nomad Commuter Pack",
    rating: 5,
  },
  {
    id: "rev-3",
    quote:
      "Clear pricing, smooth checkout experience, and responsive customer support when I adjusted my delivery window for the Apex Chrono Watch 7.",
    author: "Mei-Ling Chen",
    location: "Singapore",
    productPurchased: "Apex Chrono Watch 7",
    rating: 5,
  },
];

export const BRAND_ADVANTAGES: BrandAdvantage[] = [
  {
    id: "secure-shopping",
    title: "Secure Shopping",
    description: "Encrypted checkout",
    icon: "shield",
  },
  {
    id: "fast-delivery",
    title: "Fast Delivery",
    description: "Express global shipping",
    icon: "truck",
  },
  {
    id: "easy-returns",
    title: "Easy Returns",
    description: "30-day return window",
    icon: "refresh",
  },
  {
    id: "support-247",
    title: "24/7 Support",
    description: "Dedicated care team",
    icon: "headphones",
  },
];

export const FOOTER_COLUMNS = [
  {
    heading: "Quick Links",
    links: [
      { label: "Home", href: "/" },
      { label: "Shop", href: "/shop" },
      { label: "Deals", href: "/#deals" },
      { label: "New Arrivals", href: "/#new-arrivals" },
    ],
  },
  {
    heading: "Customer Support",
    links: [
      { label: "Help Center", href: "/account" },
      { label: "Track Order", href: "/account/orders" },
      { label: "Returns & Refunds", href: "/account/orders" },
      { label: "Account Settings", href: "/account/settings" },
    ],
  },
  {
    heading: "Shopping with Us",
    links: [
      { label: "Shopping Bag", href: "/cart" },
      { label: "Checkout", href: "/checkout" },
      { label: "Wishlist", href: "/account#wishlist" },
      { label: "Sign In", href: "/auth/sign-in" },
    ],
  },
] as const;
