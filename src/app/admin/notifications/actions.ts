"use server";

import { and, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { orderEmailNotifications, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { dispatchOrderEmailNotification } from "@/lib/notifications/order-email";

async function getNotificationStoreId() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("payments.manage")).store.id;
  if (!(await getDemoAdminSession())) throw new Error("Unauthorized.");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store.id;
}

export async function retryOrderEmailNotification(formData: FormData) {
  const notificationId = String(formData.get("notificationId") ?? "").trim();
  if (!notificationId) throw new Error("Notifikasi tidak valid.");

  const storeId = await getNotificationStoreId();
  const [queued] = await db.update(orderEmailNotifications).set({
    status: "queued",
    errorMessage: null,
    updatedAt: new Date(),
  }).where(and(
    eq(orderEmailNotifications.id, notificationId),
    eq(orderEmailNotifications.storeId, storeId),
    or(
      eq(orderEmailNotifications.status, "failed"),
      eq(orderEmailNotifications.status, "queued"),
    ),
  )).returning({ id: orderEmailNotifications.id });

  if (!queued) throw new Error("Notifikasi tidak ditemukan atau tidak dapat dikirim ulang.");
  await dispatchOrderEmailNotification(queued.id);
  revalidatePath("/admin/notifications");
}
