import { OrderStatus, Prisma, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/error-handler.js";
import type {
  AdminAnalyticsQuery,
  AdminCustomerListQuery,
  UpdateAdminProfileInput,
  UpdateStoreSettingsInput,
} from "../schemas/admin.schemas.js";

const EXCLUDED_REVENUE_STATUSES: readonly OrderStatus[] = [
  OrderStatus.cancelled,
  OrderStatus.refunded,
];

const SAFE_CUSTOMER_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  isActive: true,
  createdAt: true,
} as const;

export interface AdminCustomerSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpentCents: number;
}

export async function listAdminCustomers(query: AdminCustomerListQuery) {
  const where: Prisma.UserWhereInput = {
    role: UserRole.customer,
  };

  if (query.status === "active") where.isActive = true;
  if (query.status === "inactive") where.isActive = false;

  if (query.search) {
    where.OR = [
      { fullName: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const skip = (query.page - 1) * query.pageSize;

  const [users, totalItems] = await Promise.all([
    prisma.user.findMany({
      where,
      select: SAFE_CUSTOMER_SELECT,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  const userIds = users.map((u) => u.id);
  const spendMap = new Map<string, { orderCount: number; totalSpentCents: number }>();

  if (userIds.length > 0) {
    const groupedAll = await prisma.order.groupBy({
      by: ["userId"],
      where: { userId: { in: userIds } },
      _count: { id: true },
    });
    const groupedRevenue = await prisma.order.groupBy({
      by: ["userId"],
      where: {
        userId: { in: userIds },
        status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
      },
      _sum: { totalCents: true },
    });

    for (const row of groupedAll) {
      spendMap.set(row.userId, { orderCount: row._count.id, totalSpentCents: 0 });
    }
    for (const row of groupedRevenue) {
      const prev = spendMap.get(row.userId) ?? { orderCount: 0, totalSpentCents: 0 };
      prev.totalSpentCents = row._sum.totalCents ?? 0;
      spendMap.set(row.userId, prev);
    }
  }

  const items: AdminCustomerSummary[] = users.map((u) => {
    const stats = spendMap.get(u.id) ?? { orderCount: 0, totalSpentCents: 0 };
    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      orderCount: stats.orderCount,
      totalSpentCents: stats.totalSpentCents,
    };
  });

  return {
    items,
    pagination: {
      currentPage: query.page,
      pageSize: query.pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / query.pageSize)),
    },
  };
}

export async function getAdminCustomerById(id: string) {
  const user = await prisma.user.findFirst({
    where: { id, role: UserRole.customer },
    select: {
      ...SAFE_CUSTOMER_SELECT,
      orders: {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          totalCents: true,
          currency: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  if (!user) {
    throw new HttpError(404, "Customer not found.");
  }

  const [orderCount, revenueAgg] = await Promise.all([
    prisma.order.count({ where: { userId: user.id } }),
    prisma.order.aggregate({
      where: {
        userId: user.id,
        status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
      },
      _sum: { totalCents: true },
    }),
  ]);

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    orderCount,
    totalSpentCents: revenueAgg._sum.totalCents ?? 0,
    recentOrders: user.orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      paymentStatus: o.paymentStatus,
      totalCents: o.totalCents,
      currency: o.currency,
      createdAt: o.createdAt.toISOString(),
    })),
  };
}

export async function getAdminAnalytics(query: AdminAnalyticsQuery) {
  const since = new Date(Date.now() - query.days * 24 * 60 * 60 * 1000);

  const [
    totalCustomers,
    totalOrders,
    revenueAgg,
    statusGroups,
    recentEligibleOrders,
    topItemsGrouped,
  ] = await Promise.all([
    prisma.user.count({ where: { role: UserRole.customer } }),
    prisma.order.count(),
    prisma.order.aggregate({
      where: { status: { notIn: [...EXCLUDED_REVENUE_STATUSES] } },
      _sum: { totalCents: true },
      _count: { id: true },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.order.findMany({
      where: {
        createdAt: { gte: since },
        status: { notIn: [...EXCLUDED_REVENUE_STATUSES] },
      },
      select: { totalCents: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.orderItem.groupBy({
      by: ["productId", "productName", "sku"],
      where: {
        order: { status: { notIn: [...EXCLUDED_REVENUE_STATUSES] } },
      },
      _sum: { quantity: true, lineTotalCents: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);

  const eligibleOrdersCount = revenueAgg._count.id;
  const revenueCents = revenueAgg._sum.totalCents ?? 0;
  const averageOrderValueCents =
    eligibleOrdersCount > 0 ? Math.round(revenueCents / eligibleOrdersCount) : 0;

  const orderStatusBreakdown: Record<OrderStatus, number> = {
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    refunded: 0,
  };
  for (const row of statusGroups) {
    orderStatusBreakdown[row.status] = row._count.id;
  }

  // Group eligible orders into ISO date buckets (YYYY-MM-DD).
  const trendMap = new Map<string, { orders: number; revenueCents: number }>();
  for (const o of recentEligibleOrders) {
    const dayKey = o.createdAt.toISOString().slice(0, 10);
    const prev = trendMap.get(dayKey) ?? { orders: 0, revenueCents: 0 };
    prev.orders += 1;
    prev.revenueCents += o.totalCents;
    trendMap.set(dayKey, prev);
  }

  const salesTrend = Array.from(trendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, stats]) => ({
      date,
      orders: stats.orders,
      revenueCents: stats.revenueCents,
    }));

  const bestSellingProducts = topItemsGrouped.map((row) => ({
    productId: row.productId,
    productName: row.productName,
    sku: row.sku,
    unitsSold: row._sum.quantity ?? 0,
    revenueCents: row._sum.lineTotalCents ?? 0,
  }));

  return {
    periodDays: query.days,
    revenueDefinition:
      "Sum of totalCents for all orders excluding cancelled and refunded statuses.",
    totals: {
      totalCustomers,
      totalOrders,
      eligibleOrdersCount,
      revenueCents,
      averageOrderValueCents,
    },
    orderStatusBreakdown,
    salesTrend,
    bestSellingProducts,
  };
}

export async function getStoreSettings() {
  const settings = await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  return {
    id: settings.id,
    storeName: settings.storeName,
    supportEmail: settings.supportEmail,
    currency: settings.currency,
    defaultShippingCents: settings.defaultShippingCents,
    freeShippingThresholdCents: settings.freeShippingThresholdCents,
    codEnabled: settings.codEnabled,
    updatedAt: settings.updatedAt.toISOString(),
  };
}

export async function updateStoreSettings(input: UpdateStoreSettingsInput) {
  const updated = await prisma.storeSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      ...(input.storeName !== undefined ? { storeName: input.storeName } : {}),
      ...(input.supportEmail !== undefined ? { supportEmail: input.supportEmail } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.defaultShippingCents !== undefined
        ? { defaultShippingCents: input.defaultShippingCents }
        : {}),
      ...(input.freeShippingThresholdCents !== undefined
        ? { freeShippingThresholdCents: input.freeShippingThresholdCents }
        : {}),
      ...(input.codEnabled !== undefined ? { codEnabled: input.codEnabled } : {}),
    },
    update: {
      ...(input.storeName !== undefined ? { storeName: input.storeName } : {}),
      ...(input.supportEmail !== undefined ? { supportEmail: input.supportEmail } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.defaultShippingCents !== undefined
        ? { defaultShippingCents: input.defaultShippingCents }
        : {}),
      ...(input.freeShippingThresholdCents !== undefined
        ? { freeShippingThresholdCents: input.freeShippingThresholdCents }
        : {}),
      ...(input.codEnabled !== undefined ? { codEnabled: input.codEnabled } : {}),
    },
  });

  return {
    id: updated.id,
    storeName: updated.storeName,
    supportEmail: updated.supportEmail,
    currency: updated.currency,
    defaultShippingCents: updated.defaultShippingCents,
    freeShippingThresholdCents: updated.freeShippingThresholdCents,
    codEnabled: updated.codEnabled,
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function updateAdminProfile(userId: string, input: UpdateAdminProfileInput) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });

  return {
    id: updated.id,
    name: updated.fullName,
    fullName: updated.fullName,
    email: updated.email,
    phone: updated.phone,
    role: updated.role,
    createdAt: updated.createdAt.toISOString(),
  };
}
