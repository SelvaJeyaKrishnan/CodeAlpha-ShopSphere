import type { CatalogueProduct } from "@/data/catalogue";
import type { HomepageCategory, ProductBadgeVariant } from "@/data/homepage";
import type { ProductDetail } from "@/data/product-details";
import type { ApiCategory, ApiProduct } from "@/types/api";

export function formatReviewCountLabel(count: number): string {
  if (count <= 0) return "No reviews yet";
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k reviews`;
  }
  return `${count} ${count === 1 ? "review" : "reviews"}`;
}

function resolveBadge(product: ApiProduct): {
  label: string;
  variant: ProductBadgeVariant;
} {
  if (product.discountPercent !== null && product.discountPercent > 0) {
    return {
      label: `${product.discountPercent}% OFF`,
      variant: product.isBestSeller ? "bestseller" : "trending",
    };
  }
  if (product.isNew) {
    return { label: "NEW", variant: "new" };
  }
  if (product.isBestSeller) {
    return { label: "BEST SELLER", variant: "bestseller" };
  }
  return { label: "FEATURED", variant: "trending" };
}

export function mapApiCategoryToHomepage(category: ApiCategory): HomepageCategory {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    imageUrl: category.imageUrl ?? "/images/cat_electronics.png",
    imageAlt: category.name,
    href: `/shop?category=${encodeURIComponent(category.slug)}`,
  };
}

export function mapApiProductToCatalogue(
  product: ApiProduct,
  index = 0,
): CatalogueProduct {
  const badge = resolveBadge(product);
  const price = product.priceCents / 100;
  const originalPrice =
    product.compareAtPriceCents !== null
      ? product.compareAtPriceCents / 100
      : undefined;

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    shortName: product.name,
    category: product.category.name,
    categorySlug: product.category.slug,
    price,
    originalPrice,
    discountPercent: product.discountPercent ?? undefined,
    badgeLabel: badge.label,
    badgeVariant: badge.variant,
    rating: product.ratingAverage,
    reviewCountLabel: formatReviewCountLabel(product.reviewCount),
    imageUrl: product.imageUrls[0] ?? "/images/prod_headphones.png",
    imageAlt: product.name,
    href: `/product/${encodeURIComponent(product.slug)}`,
    description: product.description,
    inStock: product.inStock,
    isTrending: product.isTrending,
    isBestSeller: product.isBestSeller,
    isNew: product.isNew,
    recommendedRank: index + 1,
  };
}

export function mapApiProductToDetail(product: ApiProduct): ProductDetail {
  const mapped = mapApiProductToCatalogue(product, 0);
  const specs = product.specs ?? [];
  const gallery =
    product.imageUrls.length > 0
      ? product.imageUrls.map((url, idx) => ({
          id: `${product.id}-img-${idx}`,
          url,
          alt: `${product.name} view ${idx + 1}`,
          label: idx === 0 ? "Primary view" : `View ${idx + 1}`,
          fit: "contain" as const,
        }))
      : [
          {
            id: `${product.id}-img-0`,
            url: "/images/prod_headphones.png",
            alt: product.name,
            label: "Primary view",
            fit: "contain" as const,
          },
        ];

  return {
    ...mapped,
    fullTitle: product.name,
    sku: product.sku,
    brandLabel: product.brand ?? "ShopSphere",
    longDescription: product.description,
    stockCount: product.stockQuantity,
    // Backend Product schema does not yet store per-product color/size variants.
    colors: [],
    gallery,
    keySpecs:
      specs.length > 0
        ? specs.slice(0, 4)
        : [
            { label: "Category", value: product.category.name },
            { label: "SKU", value: product.sku },
          ],
    specifications: [
      { label: "Brand", value: product.brand ?? "ShopSphere" },
      { label: "Category", value: product.category.name },
      { label: "SKU", value: product.sku },
      {
        label: "Availability",
        value: product.inStock ? `${product.stockQuantity} in stock` : "Out of Stock",
      },
      ...specs,
    ],
    // Backend does not yet have a customer reviews table.
    reviews: [],
  };
}
