import { Router } from "express";
import { authenticate, type AuthenticatedRequest } from "../middleware/auth.js";
import { checkoutValidateSchema } from "../schemas/order-checkout.schemas.js";
import { validateCheckout } from "../services/order.service.js";

export const checkoutRouter = Router();

checkoutRouter.use(authenticate);

checkoutRouter.post("/validate", async (req: AuthenticatedRequest, res) => {
  const input = checkoutValidateSchema.parse(req.body);
  const summary = await validateCheckout(req.user!.id, input);
  res.status(200).json({ checkout: summary });
});
