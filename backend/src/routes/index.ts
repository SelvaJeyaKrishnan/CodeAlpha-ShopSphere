import { Router } from "express";
import { addressesRouter } from "./addresses.js";
import { adminRouter } from "./admin.js";
import { authRouter } from "./auth.js";
import { cartRouter } from "./cart.js";
import { categoriesRouter } from "./categories.js";
import { checkoutRouter } from "./checkout.js";
import { healthRouter } from "./health.js";
import { ordersRouter } from "./orders.js";
import { productsRouter } from "./products.js";
import { wishlistRouter } from "./wishlist.js";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/categories", categoriesRouter);
apiRouter.use("/products", productsRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/cart", cartRouter);
apiRouter.use("/wishlist", wishlistRouter);
apiRouter.use("/addresses", addressesRouter);
apiRouter.use("/checkout", checkoutRouter);
apiRouter.use("/orders", ordersRouter);
