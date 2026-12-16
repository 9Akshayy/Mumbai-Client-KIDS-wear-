import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class StockConflictError extends Error {
  variantId: string;
  available: number;
  requested: number;
  constructor(message: string, variantId: string, available: number, requested: number) {
    super(message);
    this.variantId = variantId;
    this.available = available;
    this.requested = requested;
  }
}

export function getAvailableQty(stockQty: number, reservedQty: number): number {
  return Math.max(0, stockQty - reservedQty);
}

/**
 * Atomically reserves stock inside an active Prisma transaction using row-level
 * locking (`SELECT ... FOR UPDATE`) to prevent concurrent overselling.
 */
export async function reserveStockTx(
  tx: Prisma.TransactionClient,
  items: Array<{ variantId: string; quantity: number }>,
  referenceId: string,
  actorId?: string | null
) {
  for (const item of items) {
    if (item.quantity <= 0) continue;

    // Lock the inventory row for this variant to prevent race conditions
    const rows = await tx.$queryRaw<
      Array<{ id: string; stockQty: number; reservedQty: number }>
    >`SELECT id, "stockQty", "reservedQty" FROM "Inventory" WHERE "variantId" = ${item.variantId} FOR UPDATE`;

    const inv = rows[0];
    if (!inv) {
      throw new StockConflictError(
        "Inventory record not found for selected variant",
        item.variantId,
        0,
        item.quantity
      );
    }

    const available = inv.stockQty - inv.reservedQty;
    if (available < item.quantity) {
      throw new StockConflictError(
        `Only ${Math.max(0, available)} unit(s) currently available`,
        item.variantId,
        Math.max(0, available),
        item.quantity
      );
    }

    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: {
        reservedQty: { increment: item.quantity },
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        variantId: item.variantId,
        type: "RESERVE",
        deltaQty: -item.quantity,
        balanceAfter: updated.stockQty - updated.reservedQty,
        referenceId,
        note: `Reserved for order ${referenceId}`,
        actorId: actorId ?? null,
      },
    });
  }
}

/**
 * Converts previously reserved stock into permanently deducted stock upon
 * payment capture or confirmed COD order.
 */
export async function commitReservedStockTx(
  tx: Prisma.TransactionClient,
  items: Array<{ variantId: string; quantity: number }>,
  referenceId: string,
  actorId?: string | null
) {
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const rows = await tx.$queryRaw<
      Array<{ id: string; stockQty: number; reservedQty: number }>
    >`SELECT id, "stockQty", "reservedQty" FROM "Inventory" WHERE "variantId" = ${item.variantId} FOR UPDATE`;

    const inv = rows[0];
    if (!inv) continue;

    const releaseQty = Math.min(inv.reservedQty, item.quantity);
    const newStock = Math.max(0, inv.stockQty - item.quantity);
    const newReserved = Math.max(0, inv.reservedQty - releaseQty);

    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: {
        stockQty: newStock,
        reservedQty: newReserved,
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        variantId: item.variantId,
        type: "DEDUCT",
        deltaQty: -item.quantity,
        balanceAfter: updated.stockQty - updated.reservedQty,
        referenceId,
        note: `Stock deducted on order confirmation ${referenceId}`,
        actorId: actorId ?? null,
      },
    });

    const availAfter = updated.stockQty - updated.reservedQty;
    if (availAfter <= updated.lowStockThreshold) {
      await tx.notification.create({
        data: {
          channel: "IN_APP",
          event: availAfter <= 0 ? "OUT_OF_STOCK_ALERT" : "LOW_STOCK_ALERT",
          recipient: "admin",
          subject:
            availAfter <= 0
              ? `Out of Stock Alert: Variant ${item.variantId}`
              : `Low Stock Alert (${availAfter} left): Variant ${item.variantId}`,
          body: `Available inventory dropped to ${Math.max(0, availAfter)} unit(s) after order ${referenceId}.`,
          status: "QUEUED",
        },
      });
    }
  }
}

/**
 * Releases reserved stock when an online payment fails or an unconfirmed order is cancelled.
 */
export async function releaseReservedStockTx(
  tx: Prisma.TransactionClient,
  items: Array<{ variantId: string; quantity: number }>,
  referenceId: string,
  actorId?: string | null
) {
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const rows = await tx.$queryRaw<
      Array<{ id: string; stockQty: number; reservedQty: number }>
    >`SELECT id, "stockQty", "reservedQty" FROM "Inventory" WHERE "variantId" = ${item.variantId} FOR UPDATE`;

    const inv = rows[0];
    if (!inv) continue;

    const releaseQty = Math.min(inv.reservedQty, item.quantity);
    if (releaseQty === 0) continue;

    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: {
        reservedQty: { decrement: releaseQty },
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        variantId: item.variantId,
        type: "RELEASE",
        deltaQty: releaseQty,
        balanceAfter: updated.stockQty - updated.reservedQty,
        referenceId,
        note: `Released reserved stock for ${referenceId}`,
        actorId: actorId ?? null,
      },
    });
  }
}

/**
 * Restores deducted stock when a confirmed order is cancelled or returned.
 */
export async function restoreStockTx(
  tx: Prisma.TransactionClient,
  items: Array<{ variantId: string; quantity: number }>,
  referenceId: string,
  type: "RETURN" | "ADJUST" = "RETURN",
  actorId?: string | null
) {
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const inv = await tx.inventory.findUnique({
      where: { variantId: item.variantId },
    });
    if (!inv) continue;

    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: {
        stockQty: { increment: item.quantity },
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        variantId: item.variantId,
        type,
        deltaQty: item.quantity,
        balanceAfter: updated.stockQty - updated.reservedQty,
        referenceId,
        note: `Restored stock from ${referenceId}`,
        actorId: actorId ?? null,
      },
    });
  }
}

export async function adjustInventoryAdmin(params: {
  variantId: string;
  deltaQty: number;
  note: string;
  actorId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const inv = await tx.inventory.findUnique({
      where: { variantId: params.variantId },
    });
    if (!inv) {
      throw new Error("Inventory record not found");
    }
    const nextStock = inv.stockQty + params.deltaQty;
    if (nextStock < inv.reservedQty) {
      throw new Error(
        `Cannot reduce stock below currently reserved units (${inv.reservedQty})`
      );
    }
    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: { stockQty: nextStock },
    });
    await tx.inventoryTransaction.create({
      data: {
        variantId: params.variantId,
        type: params.deltaQty >= 0 ? "RESTOCK" : "ADJUST",
        deltaQty: params.deltaQty,
        balanceAfter: updated.stockQty - updated.reservedQty,
        note: params.note,
        actorId: params.actorId,
      },
    });
    return updated;
  });
}

export async function getLowStockAlerts() {
  const items = await prisma.inventory.findMany({
    include: {
      variant: {
        include: {
          product: { select: { id: true, name: true, slug: true, sku: true } },
          size: { select: { name: true, code: true } },
          colour: { select: { name: true, hexCode: true } },
        },
      },
    },
  });

  return items
    .filter((i) => i.stockQty - i.reservedQty <= i.lowStockThreshold)
    .map((i) => ({
      ...i,
      availableQty: Math.max(0, i.stockQty - i.reservedQty),
    }));
}
