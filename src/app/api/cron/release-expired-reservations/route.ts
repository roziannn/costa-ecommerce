import { and, eq, isNotNull, lte } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

import { db } from "@/db/client";
import { carts, orderStatusHistories, orders, paymentTransactions, payments, stockReservations } from "@/db/schema";
import { releaseOrderVoucher, settleOrderInventory } from "@/lib/orders/transaction-inventory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const expired = await db.selectDistinct({ orderId: stockReservations.orderId })
    .from(stockReservations).where(and(
      eq(stockReservations.status, "reserved"),
      lte(stockReservations.expiresAt, new Date()),
      isNotNull(stockReservations.orderId),
    ));
  // Recover carts left in checkout state if a server process stopped before DOKU initialization completed.
  await db.update(carts).set({ status: "active", updatedAt: new Date() })
    .where(and(
      eq(carts.status, "checkout"),
      lte(carts.updatedAt, new Date(Date.now() - 70 * 60 * 1000)),
    ));

  let released = 0;

  for (const item of expired) {
    if (!item.orderId) continue;
    const didRelease = await db.transaction(async (tx) => {
      const [payment] = await tx.select({
        id: payments.id, status: payments.status,
      }).from(payments).innerJoin(orders, eq(orders.id, payments.orderId))
        .where(eq(orders.id, item.orderId!)).for("update").limit(1);

      if (payment?.status === "paid" || payment?.status === "success") return false;

      const [order] = await tx.select({ id: orders.id, status: orders.status })
        .from(orders).where(eq(orders.id, item.orderId!)).for("update").limit(1);
      if (!order) return false;

      if (payment?.status === "pending") {
        await tx.update(payments).set({ status: "failed", updatedAt: new Date() })
          .where(and(eq(payments.id, payment.id), eq(payments.status, "pending")));
      }
      if (payment?.status === "pending") {
        await tx.update(paymentTransactions).set({ status: "failed" })
          .where(eq(paymentTransactions.paymentId, payment.id));
      }
      if (order.status === "pending") {
        await tx.update(orders).set({ status: "payment_failed", updatedAt: new Date() })
          .where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
        await tx.insert(orderStatusHistories).values({
          orderId: order.id, fromStatus: "pending", toStatus: "payment_failed",
          note: "Payment reservation expired; inventory and voucher quota released automatically.",
        });
      }

      await settleOrderInventory(tx, order.id, false);
      await releaseOrderVoucher(tx, order.id);
      return true;
    });
    if (didRelease) released += 1;
  }

  return NextResponse.json({ success: true, expiredOrdersProcessed: released });
}
