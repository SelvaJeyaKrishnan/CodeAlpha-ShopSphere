import { Router } from "express";
import { authenticate, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  createAddressSchema,
  idParamSchema,
  updateAddressSchema,
} from "../schemas/order-checkout.schemas.js";
import {
  createAddress,
  deleteAddress,
  getAddressById,
  listAddresses,
  setDefaultAddress,
  updateAddress,
} from "../services/address.service.js";

export const addressesRouter = Router();

addressesRouter.use(authenticate);

addressesRouter.get("/", async (req: AuthenticatedRequest, res) => {
  const items = await listAddresses(req.user!.id);
  res.status(200).json({ items });
});

addressesRouter.post("/", async (req: AuthenticatedRequest, res) => {
  const input = createAddressSchema.parse(req.body);
  const address = await createAddress(req.user!.id, input);
  res.status(201).json({ address });
});

addressesRouter.get("/:id", async (req: AuthenticatedRequest, res) => {
  const { id } = idParamSchema.parse(req.params);
  const address = await getAddressById(req.user!.id, id);
  res.status(200).json({ address });
});

addressesRouter.patch("/:id", async (req: AuthenticatedRequest, res) => {
  const { id } = idParamSchema.parse(req.params);
  const input = updateAddressSchema.parse(req.body);
  const address = await updateAddress(req.user!.id, id, input);
  res.status(200).json({ address });
});

addressesRouter.patch("/:id/default", async (req: AuthenticatedRequest, res) => {
  const { id } = idParamSchema.parse(req.params);
  const address = await setDefaultAddress(req.user!.id, id);
  res.status(200).json({ address });
});

addressesRouter.delete("/:id", async (req: AuthenticatedRequest, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteAddress(req.user!.id, id);
  res.status(200).json({ message: "Address deleted successfully." });
});
