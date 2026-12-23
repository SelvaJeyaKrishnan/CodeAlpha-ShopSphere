import { z } from "zod";

const MAX_ITEM_QUANTITY = 99;

function normalizeVariant(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

const variantSchema = z
  .string()
  .max(60, "Variant value must be 60 characters or fewer.")
  .transform(normalizeVariant)
  .default("");

export const cartItemIdParamSchema = z.object({
  id: z.string().trim().min(1, "Cart item ID is required.").max(64),
});

export const wishlistProductIdParamSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required.").max(64),
});

/**
 * Intentionally omits userId, price, subtotal, and total fields.
 * Unknown client-supplied properties are stripped by Zod so ownership and pricing
 * are always computed strictly on the server.
 */
export const addCartItemSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required.").max(64),
  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(MAX_ITEM_QUANTITY, `Quantity cannot exceed ${MAX_ITEM_QUANTITY}.`)
    .default(1),
  selectedColor: variantSchema,
  selectedSize: variantSchema,
});

export const updateCartItemSchema = z.object({
  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(MAX_ITEM_QUANTITY, `Quantity cannot exceed ${MAX_ITEM_QUANTITY}.`),
});

export const addWishlistItemSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required.").max(64),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
export type AddWishlistItemInput = z.infer<typeof addWishlistItemSchema>;
