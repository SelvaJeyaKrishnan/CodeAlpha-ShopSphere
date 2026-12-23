import { Router } from "express";
import {
  categorySlugParamSchema,
  featuredQuerySchema,
  productListQuerySchema,
  relatedQuerySchema,
} from "../schemas/catalog.schemas.js";
import {
  getPublicProductBySlug,
  listFeaturedProducts,
  listPublicProducts,
  listRelatedProducts,
} from "../services/product.service.js";

export const productsRouter = Router();

productsRouter.get("/", async (req, res) => {
  const query = productListQuerySchema.parse(req.query);
  const result = await listPublicProducts(query);
  res.status(200).json(result);
});

// Mount specific routes BEFORE `/:slug` so "featured" and "related" never match as slugs.
productsRouter.get("/featured", async (req, res) => {
  const { limit } = featuredQuerySchema.parse(req.query);
  const items = await listFeaturedProducts(limit);
  res.status(200).json({ items });
});

productsRouter.get("/related/:slug", async (req, res) => {
  const { slug } = categorySlugParamSchema.parse(req.params);
  const { limit } = relatedQuerySchema.parse(req.query);
  const items = await listRelatedProducts(slug, limit);
  res.status(200).json({ items });
});

productsRouter.get("/:slug", async (req, res) => {
  const { slug } = categorySlugParamSchema.parse(req.params);
  const product = await getPublicProductBySlug(slug);
  res.status(200).json({ product });
});
