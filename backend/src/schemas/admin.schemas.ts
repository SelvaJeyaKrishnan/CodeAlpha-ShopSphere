import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+\d\s().-]{7,20}$/, "Please provide a valid phone number.")
  .nullable()
  .optional();

export const adminCustomerListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(120).optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
});

export const adminAnalyticsQuerySchema = z.object({
  days: z.coerce
    .number()
    .int()
    .refine((v) => v === 7 || v === 30 || v === 90, {
      message: "days must be 7, 30, or 90.",
    })
    .default(30),
});

export const updateStoreSettingsSchema = z
  .object({
    storeName: z.string().trim().min(2).max(100).optional(),
    supportEmail: z.string().trim().email().max(160).optional(),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code.")
      .optional(),
    defaultShippingCents: z.number().int().min(0).max(1_000_000).optional(),
    freeShippingThresholdCents: z.number().int().min(0).max(100_000_000).optional(),
    codEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one setting must be provided.",
  });

/**
 * Strictly allows only permitted non-privileged profile fields.
 * `.strict()` rejects any attempt to inject `role`, `isActive`, `email`, or `passwordHash`.
 */
export const updateAdminProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100).optional(),
    phone: phoneSchema,
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided.",
  });

export type AdminCustomerListQuery = z.infer<typeof adminCustomerListQuerySchema>;
export type AdminAnalyticsQuery = z.infer<typeof adminAnalyticsQuerySchema>;
export type UpdateStoreSettingsInput = z.infer<typeof updateStoreSettingsSchema>;
export type UpdateAdminProfileInput = z.infer<typeof updateAdminProfileSchema>;
