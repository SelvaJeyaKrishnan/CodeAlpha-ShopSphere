import { Router } from "express";
import { authenticate, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  createOrderSchema,
  idParamSchema,
  orderListQuerySchema,
} from "../schemas/order-checkout.schemas.js";
import {
  cancelCustomerOrder,
  createOrderFromCart,
  getCustomerOrderById,
  listCustomerOrders,
} from "../services/order.service.js";

export const ordersRouter = Router();

ordersRouter.use(authenticate);

ordersRouter.post("/", async (req: AuthenticatedRequest, res) => {
  const input = createOrderSchema.parse(req.body);
  const headerKey = req.header("Idempotency-Key")?.trim();
  const effectiveInput =
    !input.idempotencyKey && headerKey && headerKey.length >= 8 && headerKey.length <= 128
      ? { ...input, idempotencyKey: headerKey }
      : input;

  const { order, replayed } = await createOrderFromCart(req.user!.id, effectiveInput);
  res.status(replayed ? 200 : 201).json({ order, idempotentReplay: replayed });
});

ordersRouter.get("/", async (req: AuthenticatedRequest, res) => {
  const query = orderListQuerySchema.parse(req.query);
  const result = await listCustomerOrders(req.user!.id, query);
  res.status(200).json(result);
});

ordersRouter.get("/:id", async (req: AuthenticatedRequest, res) => {
  const { id } = idParamSchema.parse(req.params);
  const order = await getCustomerOrderById(req.user!.id, id);
  res.status(200).json({ order });
});

ordersRouter.post("/:id/cancel", async (req: AuthenticatedRequest, res) => {
  const { id } = idParamSchema.parse(req.params);
  const order = await cancelCustomerOrder(req.user!.id, id);
  res.status(200).json({ order });
});
