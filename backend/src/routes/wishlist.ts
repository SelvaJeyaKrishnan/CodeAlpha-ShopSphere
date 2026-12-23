import { Router } from "express";
import { authenticate, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  addWishlistItemSchema,
  wishlistProductIdParamSchema,
} from "../schemas/cart-wishlist.schemas.js";
import {
  addWishlistItem,
  clearWishlist,
  getWishlist,
  removeWishlistItem,
} from "../services/wishlist.service.js";

export const wishlistRouter = Router();

// Strict ownership: every wishlist route requires authentication and uses `req.user.id` only.
wishlistRouter.use(authenticate);

wishlistRouter.get("/", async (req: AuthenticatedRequest, res) => {
  const wishlist = await getWishlist(req.user!.id);
  res.status(200).json({ wishlist });
});

wishlistRouter.post("/items", async (req: AuthenticatedRequest, res) => {
  const { productId } = addWishlistItemSchema.parse(req.body);
  const wishlist = await addWishlistItem(req.user!.id, productId);
  res.status(201).json({ wishlist });
});

wishlistRouter.delete("/items/:productId", async (req: AuthenticatedRequest, res) => {
  const { productId } = wishlistProductIdParamSchema.parse(req.params);
  const wishlist = await removeWishlistItem(req.user!.id, productId);
  res.status(200).json({ wishlist });
});

wishlistRouter.delete("/", async (req: AuthenticatedRequest, res) => {
  const wishlist = await clearWishlist(req.user!.id);
  res.status(200).json({ wishlist });
});
