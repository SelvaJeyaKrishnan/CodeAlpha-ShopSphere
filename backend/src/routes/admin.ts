import { Router } from "express";
import { authenticate, requireAdmin, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  adminAnalyticsQuerySchema,
  adminCustomerListQuerySchema,
  updateAdminProfileSchema,
  updateStoreSettingsSchema,
} from "../schemas/admin.schemas.js";
import {
  getAdminAnalytics,
  getAdminCustomerById,
  getStoreSettings,
  listAdminCustomers,
  updateAdminProfile,
  updateStoreSettings,
} from "../services/admin.service.js";
import {
  adminProductListQuerySchema,
  createCategorySchema,
  createProductSchema,
  idParamSchema,
  updateCategorySchema,
  updateProductSchema,
} from "../schemas/catalog.schemas.js";
import {
  adminUpdateOrderStatusSchema,
  orderListQuerySchema,
} from "../schemas/order-checkout.schemas.js";
import {
  getAdminOrderById,
  listAdminOrders,
  updateAdminOrderStatus,
} from "../services/order.service.js";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "../services/category.service.js";
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminProductById,
  listAdminProducts,
  updateAdminProduct,
} from "../services/product.service.js";

export const adminRouter = Router();

// Every admin route requires a valid DB-verified session AND store_admin or ops_manager role.
adminRouter.use(authenticate, requireAdmin);

// --- Categories ---
adminRouter.post("/categories", async (req, res) => {
  const input = createCategorySchema.parse(req.body);
  const category = await createCategory(input);
  res.status(201).json({ category });
});

adminRouter.patch("/categories/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const input = updateCategorySchema.parse(req.body);
  const category = await updateCategory(id, input);
  res.status(200).json({ category });
});

adminRouter.delete("/categories/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteCategory(id);
  res.status(200).json({ message: "Category deleted successfully." });
});

// --- Products ---
adminRouter.get("/products", async (req, res) => {
  const query = adminProductListQuerySchema.parse(req.query);
  const result = await listAdminProducts(query);
  res.status(200).json(result);
});

adminRouter.get("/products/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const product = await getAdminProductById(id);
  res.status(200).json({ product });
});

adminRouter.post("/products", async (req, res) => {
  const input = createProductSchema.parse(req.body);
  const product = await createAdminProduct(input);
  res.status(201).json({ product });
});

adminRouter.patch("/products/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const input = updateProductSchema.parse(req.body);
  const product = await updateAdminProduct(id, input);
  res.status(200).json({ product });
});

adminRouter.delete("/products/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteAdminProduct(id);
  res.status(200).json({ message: "Product deleted successfully." });
});

// --- Orders ---
adminRouter.get("/orders", async (req, res) => {
  const query = orderListQuerySchema.parse(req.query);
  const result = await listAdminOrders(query);
  res.status(200).json(result);
});

adminRouter.get("/orders/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const order = await getAdminOrderById(id);
  res.status(200).json({ order });
});

adminRouter.patch("/orders/:id/status", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const input = adminUpdateOrderStatusSchema.parse(req.body);
  const order = await updateAdminOrderStatus(id, input);
  res.status(200).json({ order });
});

// --- Customers ---
adminRouter.get("/customers", async (req, res) => {
  const query = adminCustomerListQuerySchema.parse(req.query);
  const result = await listAdminCustomers(query);
  res.status(200).json(result);
});

adminRouter.get("/customers/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const customer = await getAdminCustomerById(id);
  res.status(200).json({ customer });
});

// --- Analytics ---
adminRouter.get("/analytics", async (req, res) => {
  const query = adminAnalyticsQuerySchema.parse(req.query);
  const analytics = await getAdminAnalytics(query);
  res.status(200).json({ analytics });
});

// --- Store Settings ---
adminRouter.get("/settings", async (_req, res) => {
  const settings = await getStoreSettings();
  res.status(200).json({ settings });
});

adminRouter.patch("/settings", async (req, res) => {
  const input = updateStoreSettingsSchema.parse(req.body);
  const settings = await updateStoreSettings(input);
  res.status(200).json({ settings });
});

// --- Admin Profile (never permits role/privilege escalation) ---
adminRouter.patch("/profile", async (req: AuthenticatedRequest, res) => {
  const input = updateAdminProfileSchema.parse(req.body);
  const user = await updateAdminProfile(req.user!.id, input);
  res.status(200).json({ user });
});
