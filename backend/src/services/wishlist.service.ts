import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/error-handler.js";

export interface WishlistItemResponse {
  id: string;
  productId: string;
  createdAt: Date;
  product: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    brand: string | null;
    imageUrl: string | null;
    priceCents: number;
    compareAtPriceCents: number | null;
    discountPercent: number | null;
    inStock: boolean;
    stockQuantity: number;
    isActive: boolean;
    ratingAverage: number;
    reviewCount: number;
    category: {
      id: string;
      name: string;
      slug: string;
    };
  };
}

export interface WishlistResponse {
  itemCount: number;
  items: WishlistItemResponse[];
}

const WISHLIST_SELECT = {
  id: true,
  productId: true,
  createdAt: true,
  product: {
    select: {
      id: true,
      sku: true,
      name: true,
      slug: true,
      brand: true,
      imageUrls: true,
      priceCents: true,
      compareAtPriceCents: true,
      stockQuantity: true,
      isActive: true,
      ratingAverage: true,
      reviewCount: true,
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
          isActive: true,
        },
      },
    },
  },
} satisfies Prisma.WishlistItemSelect;

type SelectedWishlistItem = Prisma.WishlistItemGetPayload<{
  select: typeof WISHLIST_SELECT;
}>;

function computeDiscountPercent(
  priceCents: number,
  compareAtPriceCents: number | null,
): number | null {
  if (compareAtPriceCents === null || compareAtPriceCents <= priceCents) return null;
  return Math.round(((compareAtPriceCents - priceCents) / compareAtPriceCents) * 100);
}

function toWishlistItemResponse(row: SelectedWishlistItem): WishlistItemResponse {
  return {
    id: row.id,
    productId: row.productId,
    createdAt: row.createdAt,
    product: {
      id: row.product.id,
      sku: row.product.sku,
      name: row.product.name,
      slug: row.product.slug,
      brand: row.product.brand,
      imageUrl: row.product.imageUrls[0] ?? null,
      priceCents: row.product.priceCents,
      compareAtPriceCents: row.product.compareAtPriceCents,
      discountPercent: computeDiscountPercent(
        row.product.priceCents,
        row.product.compareAtPriceCents,
      ),
      inStock:
        row.product.isActive &&
        row.product.category.isActive &&
        row.product.stockQuantity > 0,
      stockQuantity: row.product.stockQuantity,
      isActive: row.product.isActive,
      ratingAverage: row.product.ratingAverage,
      reviewCount: row.product.reviewCount,
      category: {
        id: row.product.category.id,
        name: row.product.category.name,
        slug: row.product.category.slug,
      },
    },
  };
}

export async function getWishlist(userId: string): Promise<WishlistResponse> {
  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    select: WISHLIST_SELECT,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
  });

  const items = rows.map(toWishlistItemResponse);
  return {
    itemCount: items.length,
    items,
  };
}

export async function addWishlistItem(
  userId: string,
  productId: string,
): Promise<WishlistResponse> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      isActive: true,
      category: { select: { isActive: true } },
    },
  });

  if (!product) {
    throw new HttpError(404, "Product not found.");
  }
  if (!product.isActive || !product.category.isActive) {
    throw new HttpError(400, "This product is currently unavailable.");
  }

  try {
    await prisma.wishlistItem.create({
      data: {
        userId,
        productId,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "Product is already in your wishlist.");
    }
    throw err;
  }

  return getWishlist(userId);
}

export async function removeWishlistItem(
  userId: string,
  productId: string,
): Promise<WishlistResponse> {
  const deleted = await prisma.wishlistItem.deleteMany({
    where: { userId, productId },
  });

  if (deleted.count === 0) {
    throw new HttpError(404, "Product is not in your wishlist.");
  }

  return getWishlist(userId);
}

export async function clearWishlist(userId: string): Promise<WishlistResponse> {
  await prisma.wishlistItem.deleteMany({
    where: { userId },
  });

  return getWishlist(userId);
}
