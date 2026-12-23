import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/error-handler.js";
import type {
  AddCartItemInput,
  UpdateCartItemInput,
} from "../schemas/cart-wishlist.schemas.js";

export type CartStockWarning = "out_of_stock" | "exceeds_stock" | "low_stock" | null;

export interface CartItemResponse {
  id: string;
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  unitPriceCents: number;
  lineSubtotalCents: number;
  isAvailable: boolean;
  stockWarning: CartStockWarning;
  maxQuantity: number;
  product: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    brand: string | null;
    imageUrl: string | null;
    priceCents: number;
    compareAtPriceCents: number | null;
    stockQuantity: number;
    isActive: boolean;
    category: {
      id: string;
      name: string;
      slug: string;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface CartResponse {
  itemCount: number;
  subtotalCents: number;
  currency: "USD";
  hasAvailabilityIssues: boolean;
  items: CartItemResponse[];
}

const CART_ITEM_SELECT = {
  id: true,
  productId: true,
  quantity: true,
  selectedColor: true,
  selectedSize: true,
  createdAt: true,
  updatedAt: true,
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
      reorderThreshold: true,
      isActive: true,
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
} satisfies Prisma.CartItemSelect;

type SelectedCartItem = Prisma.CartItemGetPayload<{ select: typeof CART_ITEM_SELECT }>;

function computeStockWarning(
  quantity: number,
  stockQuantity: number,
  reorderThreshold: number,
  productActive: boolean,
  categoryActive: boolean,
): { isAvailable: boolean; stockWarning: CartStockWarning } {
  if (!productActive || !categoryActive || stockQuantity <= 0) {
    return { isAvailable: false, stockWarning: "out_of_stock" };
  }
  if (quantity > stockQuantity) {
    return { isAvailable: true, stockWarning: "exceeds_stock" };
  }
  if (stockQuantity < reorderThreshold) {
    return { isAvailable: true, stockWarning: "low_stock" };
  }
  return { isAvailable: true, stockWarning: null };
}

function toCartItemResponse(row: SelectedCartItem): CartItemResponse {
  const { isAvailable, stockWarning } = computeStockWarning(
    row.quantity,
    row.product.stockQuantity,
    row.product.reorderThreshold,
    row.product.isActive,
    row.product.category.isActive,
  );
  const unitPriceCents = row.product.priceCents;

  return {
    id: row.id,
    productId: row.productId,
    quantity: row.quantity,
    selectedColor: row.selectedColor,
    selectedSize: row.selectedSize,
    unitPriceCents,
    lineSubtotalCents: unitPriceCents * row.quantity,
    isAvailable,
    stockWarning,
    maxQuantity: row.product.stockQuantity,
    product: {
      id: row.product.id,
      sku: row.product.sku,
      name: row.product.name,
      slug: row.product.slug,
      brand: row.product.brand,
      imageUrl: row.product.imageUrls[0] ?? null,
      priceCents: row.product.priceCents,
      compareAtPriceCents: row.product.compareAtPriceCents,
      stockQuantity: row.product.stockQuantity,
      isActive: row.product.isActive,
      category: {
        id: row.product.category.id,
        name: row.product.category.name,
        slug: row.product.category.slug,
      },
    },
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getCart(userId: string): Promise<CartResponse> {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    select: CART_ITEM_SELECT,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const items = rows.map(toCartItemResponse);
  let itemCount = 0;
  let subtotalCents = 0;
  let hasAvailabilityIssues = false;

  for (const item of items) {
    itemCount += item.quantity;
    subtotalCents += item.lineSubtotalCents;
    if (!item.isAvailable || item.stockWarning === "exceeds_stock") {
      hasAvailabilityIssues = true;
    }
  }

  return {
    itemCount,
    subtotalCents,
    currency: "USD",
    hasAvailabilityIssues,
    items,
  };
}

/**
 * Adds or merges a variant line item into the authenticated user's cart.
 * Acquires a PostgreSQL transaction-scoped advisory lock per user so concurrent
 * adds/updates serialize cleanly with zero write-conflict aborts and exact stock enforcement.
 */
export async function addCartItem(
  userId: string,
  input: AddCartItemInput,
): Promise<CartResponse> {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

    const product = await tx.product.findUnique({
      where: { id: input.productId },
      select: {
        id: true,
        name: true,
        stockQuantity: true,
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
    if (product.stockQuantity <= 0) {
      throw new HttpError(409, "This product is currently out of stock.");
    }

    const existingAllVariants = await tx.cartItem.findMany({
      where: { userId, productId: input.productId },
      select: {
        id: true,
        quantity: true,
        selectedColor: true,
        selectedSize: true,
      },
    });

    const totalExistingQty = existingAllVariants.reduce(
      (sum, row) => sum + row.quantity,
      0,
    );
    const nextTotalQty = totalExistingQty + input.quantity;

    if (nextTotalQty > product.stockQuantity) {
      const remaining = Math.max(0, product.stockQuantity - totalExistingQty);
      throw new HttpError(
        409,
        remaining === 0
          ? `Maximum available stock (${product.stockQuantity}) for "${product.name}" is already in your bag.`
          : `Only ${remaining} additional unit(s) of "${product.name}" can be added (stock: ${product.stockQuantity}).`,
      );
    }

    const matchingVariant = existingAllVariants.find(
      (row) =>
        row.selectedColor === input.selectedColor &&
        row.selectedSize === input.selectedSize,
    );

    if (matchingVariant) {
      await tx.cartItem.update({
        where: { id: matchingVariant.id },
        data: { quantity: matchingVariant.quantity + input.quantity },
      });
    } else {
      await tx.cartItem.create({
        data: {
          userId,
          productId: input.productId,
          selectedColor: input.selectedColor,
          selectedSize: input.selectedSize,
          quantity: input.quantity,
        },
      });
    }
  }, { maxWait: 10_000, timeout: 20_000 });

  return getCart(userId);
}

/**
 * Updates quantity of a single cart line item strictly owned by `userId`.
 * Uses a per-user advisory lock to validate against the shared product stock pool atomically.
 */
export async function updateCartItemQuantity(
  userId: string,
  cartItemId: string,
  input: UpdateCartItemInput,
): Promise<CartResponse> {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

    const item = await tx.cartItem.findFirst({
      where: { id: cartItemId, userId },
      select: {
        id: true,
        productId: true,
        product: {
          select: {
            name: true,
            stockQuantity: true,
            isActive: true,
            category: { select: { isActive: true } },
          },
        },
      },
    });

    if (!item) {
      throw new HttpError(404, "Cart item not found.");
    }
    if (!item.product.isActive || !item.product.category.isActive) {
      throw new HttpError(400, "This product is currently unavailable.");
    }
    if (item.product.stockQuantity <= 0) {
      throw new HttpError(409, "This product is currently out of stock.");
    }

    const otherVariants = await tx.cartItem.findMany({
      where: {
        userId,
        productId: item.productId,
        id: { not: item.id },
      },
      select: { quantity: true },
    });
    const otherQty = otherVariants.reduce((sum, row) => sum + row.quantity, 0);

    if (otherQty + input.quantity > item.product.stockQuantity) {
      const allowedForLine = Math.max(0, item.product.stockQuantity - otherQty);
      throw new HttpError(
        409,
        `Cannot set quantity to ${input.quantity}. Maximum available for this item is ${allowedForLine} (total stock: ${item.product.stockQuantity}).`,
      );
    }

    await tx.cartItem.update({
      where: { id: item.id },
      data: { quantity: input.quantity },
    });
  }, { maxWait: 10_000, timeout: 20_000 });

  return getCart(userId);
}

export async function removeCartItem(
  userId: string,
  cartItemId: string,
): Promise<CartResponse> {
  const deleted = await prisma.cartItem.deleteMany({
    where: { id: cartItemId, userId },
  });

  if (deleted.count === 0) {
    throw new HttpError(404, "Cart item not found.");
  }

  return getCart(userId);
}

export async function clearCart(userId: string): Promise<CartResponse> {
  await prisma.cartItem.deleteMany({
    where: { userId },
  });

  return getCart(userId);
}
