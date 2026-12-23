import { randomBytes } from "node:crypto";
import {
  DeliveryMethod,
  OrderStatus,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/error-handler.js";
import type {
  AdminUpdateOrderStatusInput,
  CheckoutValidateInput,
  CreateOrderInput,
  OrderListQuery,
} from "../schemas/order-checkout.schemas.js";

const TX_OPTIONS = { maxWait: 10_000, timeout: 25_000 };

/** Demo express surcharge added to StoreSettings.defaultShippingCents. */
const DEMO_EXPRESS_SURCHARGE_CENTS = 1000;

export const CANCELLABLE_ORDER_STATUSES: readonly OrderStatus[] = [
  OrderStatus.pending,
  OrderStatus.confirmed,
  OrderStatus.processing,
];

const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  [OrderStatus.pending]: [
    OrderStatus.confirmed,
    OrderStatus.processing,
    OrderStatus.cancelled,
  ],
  [OrderStatus.confirmed]: [
    OrderStatus.processing,
    OrderStatus.shipped,
    OrderStatus.cancelled,
  ],
  [OrderStatus.processing]: [OrderStatus.shipped, OrderStatus.cancelled],
  [OrderStatus.shipped]: [OrderStatus.delivered],
  [OrderStatus.delivered]: [OrderStatus.refunded],
  [OrderStatus.cancelled]: [],
  [OrderStatus.refunded]: [],
};

const ORDER_SELECT = {
  id: true,
  orderNumber: true,
  userId: true,
  shippingAddressId: true,
  shippingAddressSnapshot: true,
  status: true,
  paymentStatus: true,
  paymentMethodLabel: true,
  deliveryMethod: true,
  trackingNote: true,
  subtotalCents: true,
  discountCents: true,
  shippingCents: true,
  taxCents: true,
  totalCents: true,
  currency: true,
  createdAt: true,
  updatedAt: true,
  items: {
    select: {
      id: true,
      productId: true,
      sku: true,
      productName: true,
      variantLabel: true,
      imageUrl: true,
      unitPriceCents: true,
      quantity: true,
      lineTotalCents: true,
    },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.OrderSelect;

type SelectedOrder = Prisma.OrderGetPayload<{ select: typeof ORDER_SELECT }>;

export interface OrderResponse {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethodLabel: string | null;
  deliveryMethod: DeliveryMethod;
  trackingNote: string | null;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  currency: string;
  shippingAddressSnapshot: Prisma.JsonValue | null;
  items: Array<{
    id: string;
    productId: string;
    sku: string | null;
    productName: string;
    variantLabel: string | null;
    imageUrl: string | null;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminOrderResponse extends OrderResponse {
  customer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
}

export interface CheckoutSummaryResponse {
  currency: string;
  deliveryMethod: DeliveryMethod;
  codEnabled: boolean;
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  shippingAssumption: string;
  shippingAddress: {
    id: string;
    recipientName: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string | null;
    postalCode: string;
    countryCode: string;
    phone: string | null;
  };
  items: Array<{
    cartItemId: string;
    productId: string;
    sku: string;
    name: string;
    variantLabel: string | null;
    imageUrl: string | null;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }>;
}

function toOrderResponse(row: SelectedOrder): OrderResponse {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    status: row.status,
    paymentStatus: row.paymentStatus,
    paymentMethodLabel: row.paymentMethodLabel,
    deliveryMethod: row.deliveryMethod,
    trackingNote: row.trackingNote,
    subtotalCents: row.subtotalCents,
    discountCents: row.discountCents,
    shippingCents: row.shippingCents,
    taxCents: row.taxCents,
    totalCents: row.totalCents,
    currency: row.currency,
    shippingAddressSnapshot: row.shippingAddressSnapshot,
    items: row.items,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function formatVariantLabel(color: string, size: string): string | null {
  const parts = [color, size].map((s) => s.trim()).filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}

function generateOrderNumber(): string {
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `SS-${suffix}`;
}

function computeShippingCents(
  deliveryMethod: DeliveryMethod,
  subtotalCents: number,
  defaultShippingCents: number,
  freeShippingThresholdCents: number,
): number {
  if (deliveryMethod === DeliveryMethod.express) {
    return defaultShippingCents + DEMO_EXPRESS_SURCHARGE_CENTS;
  }
  return subtotalCents >= freeShippingThresholdCents ? 0 : defaultShippingCents;
}

function paymentMethodDisplayLabel(method: CreateOrderInput["paymentMethod"]): string {
  return method === "cod"
    ? "Cash on Delivery (Demo)"
    : "Simulated Card (Demo — No Payment Processed)";
}

async function getSettingsSnapshot(client: Prisma.TransactionClient | typeof prisma) {
  const settings = await client.storeSettings.findUnique({
    where: { id: "default" },
  });

  return (
    settings ?? {
      currency: "USD",
      defaultShippingCents: 1500,
      freeShippingThresholdCents: 15000,
      codEnabled: true,
    }
  );
}

async function loadValidatedCheckoutState(
  client: Prisma.TransactionClient | typeof prisma,
  userId: string,
  shippingAddressId: string,
  deliveryMethod: DeliveryMethod,
) {
  const address = await client.address.findFirst({
    where: { id: shippingAddressId, userId },
    select: {
      id: true,
      recipientName: true,
      line1: true,
      line2: true,
      city: true,
      state: true,
      postalCode: true,
      countryCode: true,
      phone: true,
    },
  });

  if (!address) {
    throw new HttpError(400, "Selected shipping address was not found.");
  }

  const cartItems = await client.cartItem.findMany({
    where: { userId },
    select: {
      id: true,
      productId: true,
      quantity: true,
      selectedColor: true,
      selectedSize: true,
      product: {
        select: {
          id: true,
          sku: true,
          name: true,
          priceCents: true,
          stockQuantity: true,
          isActive: true,
          imageUrls: true,
          category: { select: { isActive: true } },
        },
      },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  if (cartItems.length === 0) {
    throw new HttpError(400, "Your shopping bag is empty.");
  }

  const quantityByProduct = new Map<string, number>();
  for (const item of cartItems) {
    if (!item.product.isActive || !item.product.category.isActive) {
      throw new HttpError(409, `"${item.product.name}" is no longer available.`);
    }
    const nextQty = (quantityByProduct.get(item.productId) ?? 0) + item.quantity;
    quantityByProduct.set(item.productId, nextQty);
  }

  for (const [productId, requiredQty] of quantityByProduct.entries()) {
    const sample = cartItems.find((item) => item.productId === productId)!;
    if (sample.product.stockQuantity < requiredQty) {
      throw new HttpError(
        409,
        sample.product.stockQuantity <= 0
          ? `"${sample.product.name}" is currently out of stock.`
          : `Insufficient stock for "${sample.product.name}". Requested ${requiredQty}, available ${sample.product.stockQuantity}.`,
      );
    }
  }

  const settings = await getSettingsSnapshot(client);
  let subtotalCents = 0;
  let itemCount = 0;

  const lineItems = cartItems.map((item) => {
    const unitPriceCents = item.product.priceCents;
    const lineTotalCents = unitPriceCents * item.quantity;
    subtotalCents += lineTotalCents;
    itemCount += item.quantity;

    return {
      cartItemId: item.id,
      productId: item.productId,
      sku: item.product.sku,
      productName: item.product.name,
      variantLabel: formatVariantLabel(item.selectedColor, item.selectedSize),
      imageUrl: item.product.imageUrls[0] ?? null,
      unitPriceCents,
      quantity: item.quantity,
      lineTotalCents,
    };
  });

  const discountCents = 0;
  const taxCents = 0;
  const shippingCents = computeShippingCents(
    deliveryMethod,
    subtotalCents,
    settings.defaultShippingCents,
    settings.freeShippingThresholdCents,
  );
  const totalCents = subtotalCents - discountCents + shippingCents + taxCents;

  return {
    address,
    settings,
    lineItems,
    quantityByProduct,
    itemCount,
    subtotalCents,
    discountCents,
    shippingCents,
    taxCents,
    totalCents,
  };
}

export async function validateCheckout(
  userId: string,
  input: CheckoutValidateInput,
): Promise<CheckoutSummaryResponse> {
  const state = await loadValidatedCheckoutState(
    prisma,
    userId,
    input.shippingAddressId,
    input.deliveryMethod,
  );

  return {
    currency: state.settings.currency,
    deliveryMethod: input.deliveryMethod,
    codEnabled: state.settings.codEnabled,
    itemCount: state.itemCount,
    subtotalCents: state.subtotalCents,
    discountCents: state.discountCents,
    shippingCents: state.shippingCents,
    taxCents: state.taxCents,
    totalCents: state.totalCents,
    shippingAssumption:
      "Demo shipping estimates derived from StoreSettings. Standard is free above threshold; Express adds $10.00 flat demo surcharge. Tax and coupon discounts are 0.",
    shippingAddress: state.address,
    items: state.lineItems.map((item) => ({
      cartItemId: item.cartItemId,
      productId: item.productId,
      sku: item.sku,
      name: item.productName,
      variantLabel: item.variantLabel,
      imageUrl: item.imageUrl,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      lineTotalCents: item.lineTotalCents,
    })),
  };
}

export async function createOrderFromCart(
  userId: string,
  input: CreateOrderInput,
): Promise<{ order: OrderResponse; replayed: boolean }> {
  if (input.idempotencyKey) {
    const existing = await prisma.order.findFirst({
      where: { userId, idempotencyKey: input.idempotencyKey },
      select: ORDER_SELECT,
    });
    if (existing) {
      return { order: toOrderResponse(existing), replayed: true };
    }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

      if (input.idempotencyKey) {
        const existing = await tx.order.findFirst({
          where: { userId, idempotencyKey: input.idempotencyKey },
          select: ORDER_SELECT,
        });
        if (existing) {
          return { order: toOrderResponse(existing), replayed: true };
        }
      }

      const state = await loadValidatedCheckoutState(
        tx,
        userId,
        input.shippingAddressId,
        input.deliveryMethod,
      );

      if (input.paymentMethod === "cod" && !state.settings.codEnabled) {
        throw new HttpError(400, "Cash on Delivery is currently disabled.");
      }

      // Sort product IDs ascending to guarantee consistent lock order and prevent AB/BA deadlocks.
      const sortedProducts = Array.from(state.quantityByProduct.entries()).sort(
        ([a], [b]) => a.localeCompare(b),
      );

      for (const [productId, requiredQty] of sortedProducts) {
        const deducted = await tx.product.updateMany({
          where: {
            id: productId,
            isActive: true,
            stockQuantity: { gte: requiredQty },
          },
          data: {
            stockQuantity: { decrement: requiredQty },
          },
        });

        if (deducted.count !== 1) {
          const prod = state.lineItems.find((item) => item.productId === productId);
          throw new HttpError(
            409,
            `Insufficient stock to fulfill "${prod?.productName ?? "product"}". Please review your bag and try again.`,
          );
        }
      }

      const addressSnapshot = {
        recipientName: state.address.recipientName,
        line1: state.address.line1,
        line2: state.address.line2,
        city: state.address.city,
        state: state.address.state,
        postalCode: state.address.postalCode,
        countryCode: state.address.countryCode,
        phone: state.address.phone,
      };

      const created = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          idempotencyKey: input.idempotencyKey ?? null,
          userId,
          shippingAddressId: state.address.id,
          shippingAddressSnapshot: addressSnapshot,
          status: OrderStatus.pending,
          // Honest demo payment state: never mark an order paid without verified payment evidence.
          paymentStatus: PaymentStatus.pending,
          paymentMethodLabel: paymentMethodDisplayLabel(input.paymentMethod),
          deliveryMethod: input.deliveryMethod,
          trackingNote: "Order received (demo prototype — no payment processed).",
          subtotalCents: state.subtotalCents,
          discountCents: state.discountCents,
          shippingCents: state.shippingCents,
          taxCents: state.taxCents,
          totalCents: state.totalCents,
          currency: state.settings.currency,
          items: {
            create: state.lineItems.map((item) => ({
              productId: item.productId,
              sku: item.sku,
              productName: item.productName,
              variantLabel: item.variantLabel,
              imageUrl: item.imageUrl,
              unitPriceCents: item.unitPriceCents,
              quantity: item.quantity,
              lineTotalCents: item.lineTotalCents,
            })),
          },
        },
        select: ORDER_SELECT,
      });

      await tx.cartItem.deleteMany({ where: { userId } });

      return { order: toOrderResponse(created), replayed: false };
    }, TX_OPTIONS);

    return result;
  } catch (err) {
    if (
      input.idempotencyKey &&
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const existing = await prisma.order.findFirst({
        where: { userId, idempotencyKey: input.idempotencyKey },
        select: ORDER_SELECT,
      });
      if (existing) {
        return { order: toOrderResponse(existing), replayed: true };
      }
    }
    throw err;
  }
}

async function restoreOrderInventory(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<void> {
  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { productId: true, quantity: true },
  });

  const qtyByProduct = new Map<string, number>();
  for (const item of items) {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
  }

  const sorted = Array.from(qtyByProduct.entries()).sort(([a], [b]) => a.localeCompare(b));
  for (const [productId, quantity] of sorted) {
    await tx.product.updateMany({
      where: { id: productId },
      data: { stockQuantity: { increment: quantity } },
    });
  }
}

export async function listCustomerOrders(
  userId: string,
  query: OrderListQuery,
): Promise<{
  items: OrderResponse[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}> {
  const where: Prisma.OrderWhereInput = { userId };
  if (query.status) where.status = query.status;
  const skip = (query.page - 1) * query.pageSize;

  const [totalItems, rows] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      select: ORDER_SELECT,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take: query.pageSize,
    }),
  ]);

  return {
    items: rows.map(toOrderResponse),
    pagination: {
      currentPage: query.page,
      pageSize: query.pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / query.pageSize)),
    },
  };
}

export async function getCustomerOrderById(
  userId: string,
  orderId: string,
): Promise<OrderResponse> {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    select: ORDER_SELECT,
  });

  if (!order) {
    throw new HttpError(404, "Order not found.");
  }

  return toOrderResponse(order);
}

/**
 * Atomically transitions a cancellable customer order to `cancelled` and restores
 * deducted inventory exactly once. Prevents repeated cancellation / double restock.
 */
export async function cancelCustomerOrder(
  userId: string,
  orderId: string,
): Promise<OrderResponse> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findFirst({
      where: { id: orderId, userId },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new HttpError(404, "Order not found.");
    }

    if (!CANCELLABLE_ORDER_STATUSES.includes(existing.status)) {
      throw new HttpError(
        409,
        `Order in "${existing.status}" status cannot be cancelled.`,
      );
    }

    const claimed = await tx.order.updateMany({
      where: {
        id: orderId,
        userId,
        status: { in: [...CANCELLABLE_ORDER_STATUSES] },
      },
      data: {
        status: OrderStatus.cancelled,
        trackingNote: "Cancelled by customer. Reserved stock restored.",
      },
    });

    if (claimed.count !== 1) {
      throw new HttpError(409, "Order has already been cancelled or updated.");
    }

    await restoreOrderInventory(tx, orderId);

    const updated = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: ORDER_SELECT,
    });
    return toOrderResponse(updated);
  }, TX_OPTIONS);
}

const ADMIN_ORDER_SELECT = {
  ...ORDER_SELECT,
  user: {
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
    },
  },
} satisfies Prisma.OrderSelect;

type SelectedAdminOrder = Prisma.OrderGetPayload<{ select: typeof ADMIN_ORDER_SELECT }>;

function toAdminOrderResponse(row: SelectedAdminOrder): AdminOrderResponse {
  return {
    ...toOrderResponse(row),
    customer: row.user,
  };
}

export async function listAdminOrders(query: OrderListQuery): Promise<{
  items: AdminOrderResponse[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}> {
  const where: Prisma.OrderWhereInput = {};
  if (query.status) where.status = query.status;
  const skip = (query.page - 1) * query.pageSize;

  const [totalItems, rows] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      select: ADMIN_ORDER_SELECT,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take: query.pageSize,
    }),
  ]);

  return {
    items: rows.map(toAdminOrderResponse),
    pagination: {
      currentPage: query.page,
      pageSize: query.pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / query.pageSize)),
    },
  };
}

export async function getAdminOrderById(orderId: string): Promise<AdminOrderResponse> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: ADMIN_ORDER_SELECT,
  });

  if (!order) {
    throw new HttpError(404, "Order not found.");
  }

  return toAdminOrderResponse(order);
}

/**
 * Updates fulfillment status following the strict transition state machine.
 * Never mutates paymentStatus to `paid` — payment remains strictly separated.
 * Restores stock atomically when cancelling a cancellable order.
 */
export async function updateAdminOrderStatus(
  orderId: string,
  input: AdminUpdateOrderStatusInput,
): Promise<AdminOrderResponse> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true, trackingNote: true },
    });

    if (!existing) {
      throw new HttpError(404, "Order not found.");
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[existing.status];
    if (!allowedNext.includes(input.status)) {
      throw new HttpError(
        409,
        `Invalid status transition from "${existing.status}" to "${input.status}".`,
      );
    }

    const claimed = await tx.order.updateMany({
      where: { id: orderId, status: existing.status },
      data: {
        status: input.status,
        trackingNote:
          input.trackingNote !== undefined
            ? input.trackingNote
            : `Order status updated to ${input.status}.`,
      },
    });

    if (claimed.count !== 1) {
      throw new HttpError(409, "Order status was modified concurrently. Please retry.");
    }

    if (
      input.status === OrderStatus.cancelled &&
      CANCELLABLE_ORDER_STATUSES.includes(existing.status)
    ) {
      await restoreOrderInventory(tx, orderId);
    }

    const updated = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: ADMIN_ORDER_SELECT,
    });
    return toAdminOrderResponse(updated);
  }, TX_OPTIONS);
}
