import { Router } from "express";
import { authenticate, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  addCartItemSchema,
  cartItemIdParamSchema,
  updateCartItemSchema,
} from "../schemas/cart-wishlist.schemas.js";
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItemQuantity,
} from "../services/cart.service.js";

export const cartRouter = Router();

// Strict ownership: every cart route requires authentication and uses `req.user.id` only.
cartRouter.use(authenticate);

cartRouter.get("/", async (req: AuthenticatedRequest, res) => {
  const cart = await getCart(req.user!.id);
  res.status(200).json({ cart });
});

cartRouter.post("/items", async (req: AuthenticatedRequest, res) => {
  const input = addCartItemSchema.parse(req.body);
  const cart = await addCartItem(req.user!.id, input);
  res.status(200).json({ cart });
});

cartRouter.patch("/items/:id", async (req: AuthenticatedRequest, res) => {
  const { id } = cartItemIdParamSchema.parse(req.params);
  const input = updateCartItemSchema.parse(req.body);
  const cart = await updateCartItemQuantity(req.user!.id, id, input);
  res.status(200).json({ cart });
});

cartRouter.delete("/items/:id", async (req: AuthenticatedRequest, res) => {
  const { id } = cartItemIdParamSchema.parse(req.params);
  const cart = await removeCartItem(req.user!.id, id);
  res.status(200).json({ cart });
});

cartRouter.delete("/", async (req: AuthenticatedRequest, res) => {
  const cart = await clearCart(req.user!.id);
  res.status(200).json({ cart });
});
