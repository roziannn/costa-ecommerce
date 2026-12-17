"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { orderStatusHistories, orders, payments, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

const transitions: Record<string, string[]> = {
  paid: ["processing"],
  processing: ["shipped", "cancelled"],
  shipped: ["completed"],
};

export async function updateOrderStatus(formData: FormData) {
  const orderId = String(formData.get("orderId") ?? "");
  const nextStatus = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  if (!orderId || !Object.values(transitions).some((values) => values.includes(nextStatus))) {
    throw new Error("Invalid order status update.");
  }

  const { userId } = await auth();
  let storeId: string;
  let actorUserId: string | null = null;
  if (userId) {
    const access = await requireStorePermission("payments.manage");
    storeId = access.store.id;
    actorUserId = access.user.id;
  } else {
    if (!(await getDemoAdminSession())) throw new Error("Unauthorized.");
    const [store] = await db.select({ id: stores.id }).from(stores)
      .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
    if (!store) throw new Error("Store not found.");
    storeId = store.id;
  }

  await db.transaction(async (tx) => {
    const [order] = await tx.select({ id: orders.id, status: orders.status })
      .from(orders).innerJoin(payments, eq(payments.orderId, orders.id))
      .where(and(eq(orders.id, orderId), eq(orders.storeId, storeId), eq(payments.status, "paid")))
      .limit(1);
    if (!order) throw new Error("Paid order not found.");
    if (!transitions[order.status]?.includes(nextStatus)) {
      throw new Error("This order cannot move to the selected status.");
    }

    const [updated] = await tx.update(orders).set({ status: nextStatus, updatedAt: new Date() })
      .where(and(eq(orders.id, order.id), eq(orders.status, order.status))).returning({ id: orders.id });
    if (!updated) throw new Error("Order status changed. Refresh and try again.");

    await tx.insert(orderStatusHistories).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: nextStatus,
      note: note || "Updated by store owner.",
      actorUserId,
    });
  });

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}
