import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/error-handler.js";
import type {
  AdminProductListQuery,
  CreateProductInput,
  ProductListQuery,
  UpdateProductInput,
} from "../schemas/catalog.schemas.js";

export interface PaginationMeta {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ProductSpecItem {
  label: string;
  value: string;
}

export interface PublicProductResponse {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  discountPercent: number | null;
  inStock: boolean;
  stockQuantity: number;
  imageUrls: string[];
  specs: ProductSpecItem[] | null;
  ratingAverage: number;
  reviewCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  createdAt: Date;
}

export interface AdminProductResponse extends PublicProductResponse {
  reorderThreshold: number;
  isActive: boolean;
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  updatedAt: Date;
}

const PUBLIC_PRODUCT_SELECT = {
  id: true,
  sku: true,
  name: true,
  slug: true,
  brand: true,
  description: true,
  priceCents: true,
  compareAtPriceCents: true,
  stockQuantity: true,
  reorderThreshold: true,
  specs: true,
  isActive: true,
  isFeatured: true,
  isTrending: true,
  isBestSeller: true,
  isNew: true,
  ratingAverage: true,
  reviewCount: true,
  imageUrls: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.ProductSelect;

type SelectedProduct = Prisma.ProductGetPayload<{ select: typeof PUBLIC_PRODUCT_SELECT }>;

function computeDiscountPercent(
  priceCents: number,
  compareAtPriceCents: number | null,
): number | null {
  if (compareAtPriceCents === null || compareAtPriceCents <= priceCents) {
    return null;
  }
  return Math.round(((compareAtPriceCents - priceCents) / compareAtPriceCents) * 100);
}

function normalizeSpecs(raw: Prisma.JsonValue | null): ProductSpecItem[] | null {
  if (!Array.isArray(raw)) return null;
  const items: ProductSpecItem[] = [];
  for (const entry of raw) {
    if (
      typeof entry === "object" &&
      entry !== null &&
      "label" in entry &&
      "value" in entry &&
      typeof (entry as Record<string, unknown>).label === "string" &&
      typeof (entry as Record<string, unknown>).value === "string"
    ) {
      items.push({
        label: (entry as Record<string, string>).label!,
        value: (entry as Record<string, string>).value!,
      });
    }
  }
  return items.length > 0 ? items : null;
}

function computeStockStatus(
  stockQuantity: number,
  reorderThreshold: number,
): "in_stock" | "low_stock" | "out_of_stock" {
  if (stockQuantity <= 0) return "out_of_stock";
  if (stockQuantity < reorderThreshold) return "low_stock";
  return "in_stock";
}

function toPublicProduct(row: SelectedProduct): PublicProductResponse {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    brand: row.brand,
    description: row.description,
    priceCents: row.priceCents,
    compareAtPriceCents: row.compareAtPriceCents,
    discountPercent: computeDiscountPercent(row.priceCents, row.compareAtPriceCents),
    inStock: row.stockQuantity > 0,
    stockQuantity: row.stockQuantity,
    imageUrls: row.imageUrls,
    specs: normalizeSpecs(row.specs),
    ratingAverage: row.ratingAverage,
    reviewCount: row.reviewCount,
    isFeatured: row.isFeatured,
    isTrending: row.isTrending,
    isBestSeller: row.isBestSeller,
    isNew: row.isNew,
    category: row.category,
    createdAt: row.createdAt,
  };
}

function toAdminProduct(row: SelectedProduct): AdminProductResponse {
  return {
    ...toPublicProduct(row),
    reorderThreshold: row.reorderThreshold,
    isActive: row.isActive,
    stockStatus: computeStockStatus(row.stockQuantity, row.reorderThreshold),
    updatedAt: row.updatedAt,
  };
}

function buildPagination(
  currentPage: number,
  pageSize: number,
  totalItems: number,
): PaginationMeta {
  return {
    currentPage,
    pageSize,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
  };
}

function buildPublicOrderBy(
  sort: ProductListQuery["sort"],
): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ priceCents: "asc" }, { name: "asc" }];
    case "price_desc":
      return [{ priceCents: "desc" }, { name: "asc" }];
    case "newest":
      return [{ isNew: "desc" }, { createdAt: "desc" }, { name: "asc" }];
    case "rating":
      return [{ ratingAverage: "desc" }, { reviewCount: "desc" }, { name: "asc" }];
    case "featured":
    default:
      return [
        { isFeatured: "desc" },
        { isBestSeller: "desc" },
        { isTrending: "desc" },
        { createdAt: "desc" },
      ];
  }
}

export async function listPublicProducts(query: ProductListQuery): Promise<{
  items: PublicProductResponse[];
  pagination: PaginationMeta;
}> {
  const andConditions: Prisma.ProductWhereInput[] = [
    { isActive: true },
    { category: { isActive: true } },
  ];

  if (query.search) {
    andConditions.push({
      OR: [
        { name: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
        { brand: { contains: query.search, mode: "insensitive" } },
        { sku: { contains: query.search, mode: "insensitive" } },
      ],
    });
  }

  if (query.category) {
    andConditions.push({
      category: {
        isActive: true,
        OR: [
          { slug: query.category.toLowerCase() },
          { name: { equals: query.category, mode: "insensitive" } },
        ],
      },
    });
  }

  if (query.minPriceCents !== undefined || query.maxPriceCents !== undefined) {
    const priceFilter: Prisma.IntFilter = {};
    if (query.minPriceCents !== undefined) priceFilter.gte = query.minPriceCents;
    if (query.maxPriceCents !== undefined) priceFilter.lte = query.maxPriceCents;
    andConditions.push({ priceCents: priceFilter });
  }

  if (query.minRating !== undefined) {
    andConditions.push({ ratingAverage: { gte: query.minRating } });
  }

  if (query.inStock === true) {
    andConditions.push({ stockQuantity: { gt: 0 } });
  } else if (query.inStock === false) {
    andConditions.push({ stockQuantity: { lte: 0 } });
  }

  if (query.discounted === true) {
    andConditions.push({ compareAtPriceCents: { not: null } });
  }

  if (query.trending !== undefined) andConditions.push({ isTrending: query.trending });
  if (query.bestseller !== undefined) andConditions.push({ isBestSeller: query.bestseller });
  if (query.isNew !== undefined) andConditions.push({ isNew: query.isNew });
  if (query.featured !== undefined) andConditions.push({ isFeatured: query.featured });

  const where: Prisma.ProductWhereInput = { AND: andConditions };
  const skip = (query.page - 1) * query.pageSize;

  const [totalItems, rows] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      select: PUBLIC_PRODUCT_SELECT,
      orderBy: buildPublicOrderBy(query.sort),
      skip,
      take: query.pageSize,
    }),
  ]);

  return {
    items: rows.map(toPublicProduct),
    pagination: buildPagination(query.page, query.pageSize, totalItems),
  };
}

export async function getPublicProductBySlug(slug: string): Promise<PublicProductResponse> {
  const row = await prisma.product.findFirst({
    where: { slug, isActive: true, category: { isActive: true } },
    select: PUBLIC_PRODUCT_SELECT,
  });

  if (!row) {
    throw new HttpError(404, "Product not found.");
  }

  return toPublicProduct(row);
}

export async function listFeaturedProducts(limit: number): Promise<PublicProductResponse[]> {
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      category: { isActive: true },
      OR: [{ isFeatured: true }, { isBestSeller: true }, { isTrending: true }],
    },
    select: PUBLIC_PRODUCT_SELECT,
    orderBy: [
      { isFeatured: "desc" },
      { isBestSeller: "desc" },
      { isTrending: "desc" },
      { ratingAverage: "desc" },
    ],
    take: limit,
  });

  return rows.map(toPublicProduct);
}

export async function listRelatedProducts(
  slug: string,
  limit: number,
): Promise<PublicProductResponse[]> {
  const target = await prisma.product.findFirst({
    where: { slug, isActive: true },
    select: { id: true, categoryId: true },
  });

  if (!target) {
    throw new HttpError(404, "Product not found.");
  }

  const sameCategory = await prisma.product.findMany({
    where: {
      id: { not: target.id },
      categoryId: target.categoryId,
      isActive: true,
      category: { isActive: true },
    },
    select: PUBLIC_PRODUCT_SELECT,
    orderBy: [{ isFeatured: "desc" }, { ratingAverage: "desc" }],
    take: limit,
  });

  if (sameCategory.length >= limit) {
    return sameCategory.map(toPublicProduct);
  }

  const remaining = limit - sameCategory.length;
  const excludedIds = [target.id, ...sameCategory.map((item) => item.id)];

  const fallback = await prisma.product.findMany({
    where: {
      id: { notIn: excludedIds },
      isActive: true,
      category: { isActive: true },
    },
    select: PUBLIC_PRODUCT_SELECT,
    orderBy: [{ isBestSeller: "desc" }, { ratingAverage: "desc" }],
    take: remaining,
  });

  return [...sameCategory, ...fallback].map(toPublicProduct);
}

function buildAdminOrderBy(
  sort: AdminProductListQuery["sort"],
): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "name":
      return [{ name: "asc" }];
    case "price_asc":
      return [{ priceCents: "asc" }, { name: "asc" }];
    case "price_desc":
      return [{ priceCents: "desc" }, { name: "asc" }];
    case "stock":
      return [{ stockQuantity: "asc" }, { name: "asc" }];
    case "newest":
    default:
      return [{ createdAt: "desc" }, { name: "asc" }];
  }
}

export async function listAdminProducts(query: AdminProductListQuery): Promise<{
  items: AdminProductResponse[];
  pagination: PaginationMeta;
}> {
  const andConditions: Prisma.ProductWhereInput[] = [];

  if (query.search) {
    andConditions.push({
      OR: [
        { name: { contains: query.search, mode: "insensitive" } },
        { sku: { contains: query.search, mode: "insensitive" } },
        { brand: { contains: query.search, mode: "insensitive" } },
      ],
    });
  }

  if (query.categoryId) {
    andConditions.push({ categoryId: query.categoryId });
  }

  if (query.isActive !== undefined) {
    andConditions.push({ isActive: query.isActive });
  }

  if (query.stockStatus === "out_of_stock") {
    andConditions.push({ stockQuantity: { lte: 0 } });
  } else if (query.stockStatus === "low_stock") {
    andConditions.push({
      stockQuantity: { gt: 0, lt: 10 },
    });
  } else if (query.stockStatus === "in_stock") {
    andConditions.push({ stockQuantity: { gt: 0 } });
  }

  const where: Prisma.ProductWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};
  const skip = (query.page - 1) * query.pageSize;

  const [totalItems, rows] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      select: PUBLIC_PRODUCT_SELECT,
      orderBy: buildAdminOrderBy(query.sort),
      skip,
      take: query.pageSize,
    }),
  ]);

  return {
    items: rows.map(toAdminProduct),
    pagination: buildPagination(query.page, query.pageSize, totalItems),
  };
}

export async function getAdminProductById(id: string): Promise<AdminProductResponse> {
  const row = await prisma.product.findUnique({
    where: { id },
    select: PUBLIC_PRODUCT_SELECT,
  });

  if (!row) {
    throw new HttpError(404, "Product not found.");
  }

  return toAdminProduct(row);
}

export async function createAdminProduct(
  input: CreateProductInput,
): Promise<AdminProductResponse> {
  const category = await prisma.category.findUnique({
    where: { id: input.categoryId },
    select: { id: true },
  });
  if (!category) {
    throw new HttpError(400, "Selected category does not exist.");
  }

  try {
    const created = await prisma.product.create({
      data: {
        sku: input.sku,
        name: input.name,
        slug: input.slug,
        brand: input.brand ?? null,
        description: input.description,
        priceCents: input.priceCents,
        compareAtPriceCents: input.compareAtPriceCents ?? null,
        stockQuantity: input.stockQuantity,
        reorderThreshold: input.reorderThreshold,
        specs: input.specs === undefined || input.specs === null ? Prisma.JsonNull : input.specs,
        isActive: input.isActive,
        isFeatured: input.isFeatured,
        isTrending: input.isTrending,
        isBestSeller: input.isBestSeller,
        isNew: input.isNew,
        imageUrls: input.imageUrls,
        categoryId: input.categoryId,
      },
      select: PUBLIC_PRODUCT_SELECT,
    });

    return toAdminProduct(created);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "A product with this SKU or slug already exists.");
    }
    throw err;
  }
}

export async function updateAdminProduct(
  id: string,
  input: UpdateProductInput,
): Promise<AdminProductResponse> {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true, priceCents: true, compareAtPriceCents: true },
  });
  if (!existing) {
    throw new HttpError(404, "Product not found.");
  }

  if (input.categoryId !== undefined) {
    const category = await prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new HttpError(400, "Selected category does not exist.");
    }
  }

  const nextPriceCents = input.priceCents ?? existing.priceCents;
  const nextCompareAt =
    input.compareAtPriceCents !== undefined
      ? input.compareAtPriceCents
      : existing.compareAtPriceCents;

  if (nextCompareAt !== null && nextCompareAt < nextPriceCents) {
    throw new HttpError(
      400,
      "compareAtPriceCents must be greater than or equal to priceCents.",
    );
  }

  const data: Prisma.ProductUpdateInput = {
    sku: input.sku,
    name: input.name,
    slug: input.slug,
    brand: input.brand,
    description: input.description,
    priceCents: input.priceCents,
    compareAtPriceCents: input.compareAtPriceCents,
    stockQuantity: input.stockQuantity,
    reorderThreshold: input.reorderThreshold,
    isActive: input.isActive,
    isFeatured: input.isFeatured,
    isTrending: input.isTrending,
    isBestSeller: input.isBestSeller,
    isNew: input.isNew,
    imageUrls: input.imageUrls,
    category: input.categoryId ? { connect: { id: input.categoryId } } : undefined,
    specs:
      input.specs === undefined
        ? undefined
        : input.specs === null
          ? Prisma.JsonNull
          : input.specs,
  };

  try {
    const updated = await prisma.product.update({
      where: { id },
      data,
      select: PUBLIC_PRODUCT_SELECT,
    });
    return toAdminProduct(updated);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "A product with this SKU or slug already exists.");
    }
    throw err;
  }
}

/**
 * Safely deletes a product only when no historical order items reference it.
 * If referenced by past orders, returns 409 instructing admin to deactivate instead.
 */
export async function deleteAdminProduct(id: string): Promise<void> {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      _count: { select: { orderItems: true } },
    },
  });

  if (!existing) {
    throw new HttpError(404, "Product not found.");
  }

  if (existing._count.orderItems > 0) {
    throw new HttpError(
      409,
      `Cannot delete "${existing.name}" because it is referenced by ${existing._count.orderItems} historical order item(s). Deactivate the product instead to preserve order history.`,
    );
  }

  try {
    await prisma.product.delete({ where: { id } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
      throw new HttpError(
        409,
        "Cannot delete product because it is referenced by historical orders. Deactivate it instead.",
      );
    }
    throw err;
  }
}
