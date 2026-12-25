import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { inventories, inventoryMovements, orderItems, stockReservations, voucherUsages, vouchers } from "@/db/schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Reserves available stock in the default warehouse while the inventory row is locked. */
export async function reserveOrderInventory(tx: Transaction, input: {
  storeId: string; orderId: string; items: Array<{ variantId: string; quantity: number }>; expiresAt: Date;
}) {
  for (const item of input.items) {
    const [inventory] = await tx.select({
      id: inventories.id, quantityOnHand: inventories.quantityOnHand,
      quantityReserved: inventories.quantityReserved,
    }).from(inventories).where(and(
      eq(inventories.storeId, input.storeId),
      eq(inventories.variantId, item.variantId),
      eq(inventories.locationCode, "default"),
    )).for("update").limit(1);

    const available = Number(inventory?.quantityOnHand ?? 0) - Number(inventory?.quantityReserved ?? 0);
    if (!inventory || available < item.quantity) {
      throw new Error("Stok produk berubah atau tidak mencukupi. Silakan perbarui keranjang.");
    }

    await tx.update(inventories).set({
      quantityReserved: sql`${inventories.quantityReserved} + ${item.quantity}`,
      updatedAt: new Date(),
    }).where(eq(inventories.id, inventory.id));

    await tx.insert(stockReservations).values({
      storeId: input.storeId, inventoryId: inventory.id, orderId: input.orderId,
      quantity: String(item.quantity), status: "reserved", expiresAt: input.expiresAt,
    });

    await tx.insert(inventoryMovements).values({
      storeId: input.storeId, inventoryId: inventory.id, movementType: "reserve",
      quantityDelta: String(item.quantity), referenceType: "order", referenceId: input.orderId,
      note: "Stok direservasi sambil menunggu pembayaran.",
    });
  }
}

/** Finalizes or releases every still-active reservation exactly once. */
export async function settleOrderInventory(tx: Transaction, orderId: string, paid: boolean) {
  const reservations = await tx.select({
    id: stockReservations.id, inventoryId: stockReservations.inventoryId,
    storeId: stockReservations.storeId, quantity: stockReservations.quantity,
  }).from(stockReservations).where(and(
    eq(stockReservations.orderId, orderId),
    eq(stockReservations.status, "reserved"),
  )).for("update");

  for (const reservation of reservations) {
    const quantity = Number(reservation.quantity);
    if (paid) {
      const [updated] = await tx.update(inventories).set({
        quantityOnHand: sql`${inventories.quantityOnHand} - ${quantity}`,
        quantityReserved: sql`GREATEST(${inventories.quantityReserved} - ${quantity}, 0)`,
        updatedAt: new Date(),
      }).where(and(
        eq(inventories.id, reservation.inventoryId),
        sql`${inventories.quantityOnHand} >= ${quantity}`,
        sql`${inventories.quantityReserved} >= ${quantity}`,
      )).returning({ id: inventories.id });
      if (!updated) throw new Error("Inventory reservation could not be fulfilled safely.");
      await tx.insert(inventoryMovements).values({
        storeId: reservation.storeId, inventoryId: reservation.inventoryId,
        movementType: "sale", quantityDelta: String(-quantity),
        referenceType: "order", referenceId: orderId, note: "Stok dikurangi setelah pembayaran berhasil.",
      });
    } else {
      await tx.update(inventories).set({
        quantityReserved: sql`GREATEST(${inventories.quantityReserved} - ${quantity}, 0)`,
        updatedAt: new Date(),
      }).where(eq(inventories.id, reservation.inventoryId));
      await tx.insert(inventoryMovements).values({
        storeId: reservation.storeId, inventoryId: reservation.inventoryId,
        movementType: "release", quantityDelta: String(-quantity),
        referenceType: "order", referenceId: orderId, note: "Reservasi stok dilepas karena pembayaran gagal atau kedaluwarsa.",
      });
    }

    await tx.update(stockReservations).set({
      status: paid ? "fulfilled" : "released",
    }).where(and(eq(stockReservations.id, reservation.id), eq(stockReservations.status, "reserved")));
  }
}

/** Voucher usage counts pending checkouts as reserved quota; release it on failed payment. */
export async function releaseOrderVoucher(tx: Transaction, orderId: string) {
  const usages = await tx.select({
    id: voucherUsages.id, voucherId: voucherUsages.voucherId,
  }).from(voucherUsages).where(eq(voucherUsages.orderId, orderId)).for("update");

  if (!usages.length) return;
  await tx.delete(voucherUsages).where(eq(voucherUsages.orderId, orderId));
  for (const usage of usages) {
    await tx.update(vouchers).set({
      usageCount: sql`GREATEST(${vouchers.usageCount} - 1, 0)`,
      updatedAt: new Date(),
    }).where(eq(vouchers.id, usage.voucherId));
  }
}


/**
 * Restores stock for a paid order that is cancelled before dispatch.
 * Fulfilled reservations are the source of truth; marking them returned makes
 * the stock movement idempotent. Legacy orders without reservations fall back
 * to their immutable order-item snapshots.
 */
export async function restockCancelledOrder(tx: Transaction, storeId: string, orderId: string) {
  const reservations = await tx.select({
    id: stockReservations.id,
    inventoryId: stockReservations.inventoryId,
    quantity: stockReservations.quantity,
    status: stockReservations.status,
  }).from(stockReservations)
    .where(eq(stockReservations.orderId, orderId))
    .for("update");

  if (reservations.length) {
    // A paid order can have mixed reservation states after legacy/manual recovery.
    // Restore fulfilled quantities, release still-reserved quantities, and never
    // add on-hand stock for reservations that were already released or returned.
    for (const reservation of reservations) {
      const quantity = Number(reservation.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error("Jumlah reservasi stok tidak valid. Pembatalan dihentikan agar stok tidak berubah.");
      }

      if (reservation.status === "returned" || reservation.status === "released") {
        continue;
      }

      if (reservation.status === "reserved") {
        const [updatedInventory] = await tx.update(inventories).set({
          quantityReserved: sql`${inventories.quantityReserved} - ${quantity}`,
          updatedAt: new Date(),
        }).where(and(
          eq(inventories.id, reservation.inventoryId),
          eq(inventories.storeId, storeId),
          sql`${inventories.quantityReserved} >= ${quantity}`,
        )).returning({ id: inventories.id });

        if (!updatedInventory) {
          throw new Error("Stok terpesan tidak sesuai dengan reservasi. Periksa quantity_reserved sebelum membatalkan.");
        }

        await tx.insert(inventoryMovements).values({
          storeId,
          inventoryId: reservation.inventoryId,
          movementType: "release",
          quantityDelta: String(-quantity),
          referenceType: "order",
          referenceId: orderId,
          note: "Reservasi stok dilepas karena pesanan dibatalkan sebelum pembayaran stok difinalisasi.",
        });

        const [released] = await tx.update(stockReservations).set({ status: "released" })
          .where(and(
            eq(stockReservations.id, reservation.id),
            eq(stockReservations.status, "reserved"),
          )).returning({ id: stockReservations.id });
        if (!released) throw new Error("Status reservasi berubah saat pembatalan. Silakan muat ulang dan periksa stok.");
        continue;
      }

      if (reservation.status === "fulfilled") {
        const [updatedInventory] = await tx.update(inventories).set({
          quantityOnHand: sql`${inventories.quantityOnHand} + ${quantity}`,
          updatedAt: new Date(),
        }).where(and(
          eq(inventories.id, reservation.inventoryId),
          eq(inventories.storeId, storeId),
        )).returning({ id: inventories.id });

        if (!updatedInventory) {
          throw new Error("Inventory untuk pesanan ini tidak ditemukan. Stok belum dikembalikan.");
        }

        await tx.insert(inventoryMovements).values({
          storeId,
          inventoryId: reservation.inventoryId,
          movementType: "return",
          quantityDelta: String(quantity),
          referenceType: "order",
          referenceId: orderId,
          note: "Stok dikembalikan karena pesanan dibatalkan sebelum dikirim.",
        });

        const [returned] = await tx.update(stockReservations).set({ status: "returned" })
          .where(and(
            eq(stockReservations.id, reservation.id),
            eq(stockReservations.status, "fulfilled"),
          )).returning({ id: stockReservations.id });
        if (!returned) throw new Error("Status reservasi berubah saat pengembalian stok. Silakan periksa inventory.");
        continue;
      }

      throw new Error(`Status reservasi stok "${reservation.status}" tidak dikenal. Pembatalan dihentikan agar stok tidak berubah.`);
    }
    return;
  }

  // Compatibility for paid orders created before stock reservations were introduced.
  const items = await tx.select({
    variantId: orderItems.variantId,
    quantity: orderItems.quantity,
  }).from(orderItems).where(eq(orderItems.orderId, orderId));

  if (!items.length || items.some((item) => !item.variantId)) {
    throw new Error("Data item pesanan tidak cukup untuk mengembalikan stok secara aman.");
  }

  for (const item of items) {
    const [inventory] = await tx.select({ id: inventories.id })
      .from(inventories).where(and(
        eq(inventories.storeId, storeId),
        eq(inventories.variantId, item.variantId!),
        eq(inventories.locationCode, "default"),
      )).for("update").limit(1);
    if (!inventory) throw new Error("Inventory untuk salah satu variasi tidak ditemukan. Stok belum dikembalikan.");

    const quantity = Number(item.quantity);
    await tx.update(inventories).set({
      quantityOnHand: sql`${inventories.quantityOnHand} + ${quantity}`,
      updatedAt: new Date(),
    }).where(eq(inventories.id, inventory.id));
    await tx.insert(inventoryMovements).values({
      storeId,
      inventoryId: inventory.id,
      movementType: "return",
      quantityDelta: String(quantity),
      referenceType: "order",
      referenceId: orderId,
      note: "Stok dikembalikan karena pesanan lama dibatalkan sebelum dikirim.",
    });
  }
}
