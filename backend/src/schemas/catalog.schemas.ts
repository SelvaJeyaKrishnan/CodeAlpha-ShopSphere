import { z } from "zod";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SKU_RE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters.")
  .max(120, "Slug must be 120 characters or fewer.")
  .regex(SLUG_RE, "Slug must contain lowercase letters, numbers, and single hyphens only.");

const skuSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, "SKU must be at least 2 characters.")
  .max(64, "SKU must be 64 characters or fewer.")
  .regex(SKU_RE, "SKU must contain uppercase letters, numbers, and hyphens only.");

const imagePathOrUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (value) =>
      value.startsWith("/images/") ||
      value.startsWith("https://") ||
      value.startsWith("http://"),
    {
      message: "Image URL must start with /images/, https://, or http://.",
    },
  );

const productSpecSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(200),
});

const booleanQuerySchema = z
  .enum(["true", "false"])
  .transform((value) => value === "true");

export const categorySlugParamSchema = z.object({
  slug: slugSchema,
});

export const idParamSchema = z.object({
  id: z.string().trim().min(1, "ID is required.").max(64),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters.").max(80),
  slug: slugSchema,
  description: z.string().trim().max(500).nullable().optional(),
  imageUrl: imagePathOrUrlSchema.nullable().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    slug: slugSchema.optional(),
    description: z.string().trim().max(500).nullable().optional(),
    imageUrl: imagePathOrUrlSchema.nullable().optional(),
    sortOrder: z.number().int().min(0).max(10000).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export const productListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
    search: z.string().trim().max(120).optional(),
    category: z.string().trim().max(120).optional(),
    minPriceCents: z.coerce.number().int().min(0).max(100_000_000).optional(),
    maxPriceCents: z.coerce.number().int().min(0).max(100_000_000).optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    inStock: booleanQuerySchema.optional(),
    discounted: booleanQuerySchema.optional(),
    trending: booleanQuerySchema.optional(),
    bestseller: booleanQuerySchema.optional(),
    isNew: booleanQuerySchema.optional(),
    featured: booleanQuerySchema.optional(),
    sort: z
      .enum(["featured", "newest", "price_asc", "price_desc", "rating"])
      .default("featured"),
  })
  .refine(
    (q) =>
      q.minPriceCents === undefined ||
      q.maxPriceCents === undefined ||
      q.minPriceCents <= q.maxPriceCents,
    {
      path: ["maxPriceCents"],
      message: "maxPriceCents must be greater than or equal to minPriceCents.",
    },
  );

export const adminProductListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(120).optional(),
  categoryId: z.string().trim().max(64).optional(),
  isActive: booleanQuerySchema.optional(),
  stockStatus: z.enum(["all", "in_stock", "low_stock", "out_of_stock"]).default("all"),
  sort: z.enum(["newest", "name", "price_asc", "price_desc", "stock"]).default("newest"),
});

export const featuredQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(24).default(8),
});

export const relatedQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(12).default(4),
});

export const createProductSchema = z
  .object({
    sku: skuSchema,
    name: z.string().trim().min(2, "Product name must be at least 2 characters.").max(160),
    slug: slugSchema,
    brand: z.string().trim().min(1).max(100).nullable().optional(),
    description: z.string().trim().min(10, "Description must be at least 10 characters.").max(4000),
    priceCents: z.number().int().min(0, "Price must be a non-negative integer in cents.").max(100_000_000),
    compareAtPriceCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
    stockQuantity: z.number().int().min(0, "Stock quantity cannot be negative.").max(1_000_000).default(0),
    reorderThreshold: z.number().int().min(0).max(1_000_000).default(10),
    specs: z.array(productSpecSchema).max(30).nullable().optional(),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isTrending: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    isNew: z.boolean().default(false),
    imageUrls: z.array(imagePathOrUrlSchema).min(1, "At least one product image is required.").max(12),
    categoryId: z.string().trim().min(1, "Category ID is required.").max(64),
  })
  .refine(
    (data) =>
      data.compareAtPriceCents === undefined ||
      data.compareAtPriceCents === null ||
      data.compareAtPriceCents >= data.priceCents,
    {
      path: ["compareAtPriceCents"],
      message: "compareAtPriceCents must be greater than or equal to priceCents.",
    },
  );

export const updateProductSchema = z
  .object({
    sku: skuSchema.optional(),
    name: z.string().trim().min(2).max(160).optional(),
    slug: slugSchema.optional(),
    brand: z.string().trim().min(1).max(100).nullable().optional(),
    description: z.string().trim().min(10).max(4000).optional(),
    priceCents: z.number().int().min(0).max(100_000_000).optional(),
    compareAtPriceCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
    stockQuantity: z.number().int().min(0).max(1_000_000).optional(),
    reorderThreshold: z.number().int().min(0).max(1_000_000).optional(),
    specs: z.array(productSpecSchema).max(30).nullable().optional(),
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    isTrending: z.boolean().optional(),
    isBestSeller: z.boolean().optional(),
    isNew: z.boolean().optional(),
    imageUrls: z.array(imagePathOrUrlSchema).min(1).max(12).optional(),
    categoryId: z.string().trim().min(1).max(64).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
export type AdminProductListQuery = z.infer<typeof adminProductListQuerySchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
