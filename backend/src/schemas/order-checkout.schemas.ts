import { DeliveryMethod, OrderStatus } from "@prisma/client";
import { z } from "zod";

const countryCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/, "Country code must be a 2-letter ISO code (e.g. US, IN, GB).");

const optionalTrimmedString = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+\d\s().-]{7,20}$/, "Please provide a valid phone number.")
  .nullable()
  .optional();

export const idParamSchema = z.object({
  id: z.string().trim().min(1, "ID is required.").max(64),
});

export const createAddressSchema = z.object({
  label: optionalTrimmedString(40),
  recipientName: z.string().trim().min(2, "Recipient name is required.").max(100),
  line1: z.string().trim().min(3, "Address line 1 is required.").max(160),
  line2: optionalTrimmedString(160),
  city: z.string().trim().min(2, "City is required.").max(80),
  state: optionalTrimmedString(80),
  postalCode: z.string().trim().min(2, "Postal code is required.").max(20),
  countryCode: countryCodeSchema,
  phone: phoneSchema,
  isDefault: z.boolean().optional().default(false),
});

export const updateAddressSchema = z
  .object({
    label: optionalTrimmedString(40),
    recipientName: z.string().trim().min(2).max(100).optional(),
    line1: z.string().trim().min(3).max(160).optional(),
    line2: optionalTrimmedString(160),
    city: z.string().trim().min(2).max(80).optional(),
    state: optionalTrimmedString(80),
    postalCode: z.string().trim().min(2).max(20).optional(),
    countryCode: countryCodeSchema.optional(),
    phone: phoneSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export const checkoutValidateSchema = z.object({
  shippingAddressId: z.string().trim().min(1, "Shipping address ID is required.").max(64),
  deliveryMethod: z.nativeEnum(DeliveryMethod).default(DeliveryMethod.standard),
});

/**
 * Accepts only honest demo payment methods; strictly omits card numbers, CVV,
 * expiry, prices, subtotals, discounts, shipping, taxes, and grand totals.
 */
export const createOrderSchema = z.object({
  shippingAddressId: z.string().trim().min(1, "Shipping address ID is required.").max(64),
  deliveryMethod: z.nativeEnum(DeliveryMethod).default(DeliveryMethod.standard),
  paymentMethod: z.enum(["simulated_card", "cod"]).default("simulated_card"),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key must be at least 8 characters.")
    .max(128, "Idempotency key must be 128 characters or fewer.")
    .optional(),
});

export const orderListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  status: z.nativeEnum(OrderStatus).optional(),
});

export const adminUpdateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  trackingNote: z.string().trim().max(300).nullable().optional(),
});

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
export type CheckoutValidateInput = z.infer<typeof checkoutValidateSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
export type AdminUpdateOrderStatusInput = z.infer<typeof adminUpdateOrderStatusSchema>;
