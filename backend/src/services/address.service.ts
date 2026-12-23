import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/error-handler.js";
import type {
  CreateAddressInput,
  UpdateAddressInput,
} from "../schemas/order-checkout.schemas.js";

export interface AddressResponse {
  id: string;
  label: string | null;
  recipientName: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  countryCode: string;
  phone: string | null;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ADDRESS_SELECT = {
  id: true,
  label: true,
  recipientName: true,
  line1: true,
  line2: true,
  city: true,
  state: true,
  postalCode: true,
  countryCode: true,
  phone: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.AddressSelect;

const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

export async function listAddresses(userId: string): Promise<AddressResponse[]> {
  return prisma.address.findMany({
    where: { userId },
    select: ADDRESS_SELECT,
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });
}

export async function getAddressById(
  userId: string,
  addressId: string,
): Promise<AddressResponse> {
  const address = await prisma.address.findFirst({
    where: { id: addressId, userId },
    select: ADDRESS_SELECT,
  });

  if (!address) {
    throw new HttpError(404, "Address not found.");
  }

  return address;
}

export async function createAddress(
  userId: string,
  input: CreateAddressInput,
): Promise<AddressResponse> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

    const existingCount = await tx.address.count({ where: { userId } });
    const shouldBeDefault = input.isDefault || existingCount === 0;

    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        userId,
        label: input.label ?? null,
        recipientName: input.recipientName,
        line1: input.line1,
        line2: input.line2 ?? null,
        city: input.city,
        state: input.state ?? null,
        postalCode: input.postalCode,
        countryCode: input.countryCode,
        phone: input.phone ?? null,
        isDefault: shouldBeDefault,
      },
      select: ADDRESS_SELECT,
    });
  }, TX_OPTIONS);
}

export async function updateAddress(
  userId: string,
  addressId: string,
  input: UpdateAddressInput,
): Promise<AddressResponse> {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new HttpError(404, "Address not found.");
  }

  return prisma.address.update({
    where: { id: addressId },
    data: {
      label: input.label,
      recipientName: input.recipientName,
      line1: input.line1,
      line2: input.line2,
      city: input.city,
      state: input.state,
      postalCode: input.postalCode,
      countryCode: input.countryCode,
      phone: input.phone,
    },
    select: ADDRESS_SELECT,
  });
}

export async function setDefaultAddress(
  userId: string,
  addressId: string,
): Promise<AddressResponse> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

    const target = await tx.address.findFirst({
      where: { id: addressId, userId },
      select: { id: true },
    });

    if (!target) {
      throw new HttpError(404, "Address not found.");
    }

    await tx.address.updateMany({
      where: { userId, isDefault: true, id: { not: addressId } },
      data: { isDefault: false },
    });

    return tx.address.update({
      where: { id: addressId },
      data: { isDefault: true },
      select: ADDRESS_SELECT,
    });
  }, TX_OPTIONS);
}

/**
 * Prevents deleting an address referenced by historical orders.
 * Historical order snapshots remain immutable regardless.
 */
export async function deleteAddress(userId: string, addressId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

    const address = await tx.address.findFirst({
      where: { id: addressId, userId },
      select: {
        id: true,
        isDefault: true,
        _count: { select: { orders: true } },
      },
    });

    if (!address) {
      throw new HttpError(404, "Address not found.");
    }

    if (address._count.orders > 0) {
      throw new HttpError(
        409,
        "Cannot delete this address because it is linked to existing order records.",
      );
    }

    await tx.address.delete({ where: { id: addressId } });

    if (address.isDefault) {
      const next = await tx.address.findFirst({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        select: { id: true },
      });
      if (next) {
        await tx.address.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    }
  }, TX_OPTIONS);
}
