import { Router } from "express";
import { categorySlugParamSchema } from "../schemas/catalog.schemas.js";
import {
  getPublicCategoryBySlug,
  listPublicCategories,
} from "../services/category.service.js";

export const categoriesRouter = Router();

categoriesRouter.get("/", async (_req, res) => {
  const categories = await listPublicCategories();
  res.status(200).json({ items: categories });
});

categoriesRouter.get("/:slug", async (req, res) => {
  const { slug } = categorySlugParamSchema.parse(req.params);
  const category = await getPublicCategoryBySlug(slug);
  res.status(200).json({ category });
});
