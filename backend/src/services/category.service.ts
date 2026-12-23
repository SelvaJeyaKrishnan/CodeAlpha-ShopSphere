import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/error-handler.js";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../schemas/catalog.schemas.js";

export interface PublicCategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  productCount: number;
}

export interface AdminCategoryResponse extends PublicCategoryResponse {
  isActive: boolean;
  totalProductCount: number;
  createdAt: Date;
  updatedAt: Date;
}

function toPublicCategory(cat: {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  _count: { products: number };
}): PublicCategoryResponse {
  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    imageUrl: cat.imageUrl,
    sortOrder: cat.sortOrder,
    productCount: cat._count.products,
  };
}

export async function listPublicCategories(): Promise<PublicCategoryResponse[]> {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      sortOrder: true,
      _count: {
        select: {
          products: { where: { isActive: true } },
        },
      },
    },
  });

  return categories.map(toPublicCategory);
}

export async function getPublicCategoryBySlug(slug: string): Promise<PublicCategoryResponse> {
  const category = await prisma.category.findFirst({
    where: { slug, isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      sortOrder: true,
      _count: {
        select: {
          products: { where: { isActive: true } },
        },
      },
    },
  });

  if (!category) {
    throw new HttpError(404, "Category not found.");
  }

  return toPublicCategory(category);
}

export async function createCategory(
  input: CreateCategoryInput,
): Promise<AdminCategoryResponse> {
  try {
    const created = await prisma.category.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description ?? null,
        imageUrl: input.imageUrl ?? null,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        sortOrder: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { products: true } },
      },
    });

    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      description: created.description,
      imageUrl: created.imageUrl,
      sortOrder: created.sortOrder,
      isActive: created.isActive,
      productCount: 0,
      totalProductCount: created._count.products,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "A category with this name or slug already exists.");
    }
    throw err;
  }
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<AdminCategoryResponse> {
  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, "Category not found.");
  }

  try {
    const updated = await prisma.category.update({
      where: { id },
      data: input,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        sortOrder: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    const activeCount = await prisma.product.count({
      where: { categoryId: id, isActive: true },
    });

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      description: updated.description,
      imageUrl: updated.imageUrl,
      sortOrder: updated.sortOrder,
      isActive: updated.isActive,
      productCount: activeCount,
      totalProductCount: updated._count.products,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "A category with this name or slug already exists.");
    }
    throw err;
  }
}

/**
 * Prevents cascading product loss: refuses deletion if any product references this category.
 */
export async function deleteCategory(id: string): Promise<void> {
  const category = await prisma.category.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      _count: { select: { products: true } },
    },
  });

  if (!category) {
    throw new HttpError(404, "Category not found.");
  }

  if (category._count.products > 0) {
    throw new HttpError(
      409,
      `Cannot delete category "${category.name}" while ${category._count.products} product(s) are assigned to it. Reassign or deactivate them first.`,
    );
  }

  try {
    await prisma.category.delete({ where: { id } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
      throw new HttpError(
        409,
        "Cannot delete category while products are still assigned to it.",
      );
    }
    throw err;
  }
}
