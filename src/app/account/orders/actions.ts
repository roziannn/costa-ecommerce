"use server";

import { and, eq } from "drizzle-orm";
import { auth, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { orderRatings, orderStatusHistories, orders, stores } from "@/db/schema";

export async function confirmOrderReceived(formData: FormData) {
  const { userId } = await auth();
  if (!userId) throw new Error("Silakan masuk untuk mengonfirmasi pesanan.");

  const user = await currentUser();
  const email = user?.emailAddresses.find((item) => item.id === user.primaryEmailAddressId)?.emailAddress ?? user?.emailAddresses[0]?.emailAddress;
  if (!email) throw new Error("Email akun tidak ditemukan.");

  const orderId = String(formData.get("orderId") ?? "");
  if (!orderId) throw new Error("Pesanan tidak valid.");

  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");

  await db.transaction(async (tx) => {
    const [order] = await tx.select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.storeId, store.id), eq(orders.customerEmail, email)))
      .limit(1);
    if (!order) throw new Error("Pesanan tidak ditemukan.");
    if (order.status !== "shipped") throw new Error("Pesanan belum berstatus dalam pengiriman.");

    const [updated] = await tx.update(orders)
      .set({ status: "completed", updatedAt: new Date() })
      .where(and(eq(orders.id, order.id), eq(orders.status, "shipped")))
      .returning({ id: orders.id });
    if (!updated) throw new Error("Status pesanan berubah. Muat ulang halaman.");

    await tx.insert(orderStatusHistories).values({
      orderId: order.id,
      fromStatus: "shipped",
      toStatus: "completed",
      note: "Pelanggan mengonfirmasi pesanan telah diterima.",
      actorUserId: null,
    });
  });

  revalidatePath("/account/orders");
  revalidatePath("/account/orders/" + orderId);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}


export async function submitOrderRating(orderId: string, rating: number, comment: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Silakan masuk untuk memberi rating.");
  const user = await currentUser();
  const email = user?.emailAddresses.find((item) => item.id === user.primaryEmailAddressId)?.emailAddress ?? user?.emailAddresses[0]?.emailAddress;
  if (!email) throw new Error("Email akun tidak ditemukan.");
  if (!orderId || !Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error("Rating tidak valid.");
  const [store] = await db.select({ id: stores.id }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store tidak ditemukan.");
  await db.transaction(async (tx) => {
    const [order] = await tx.select({ id: orders.id, status: orders.status }).from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.storeId, store.id), eq(orders.customerEmail, email))).limit(1);
    if (!order) throw new Error("Pesanan tidak ditemukan.");
    if (order.status !== "completed") throw new Error("Rating hanya tersedia untuk pesanan yang sudah selesai.");
    const [existing] = await tx.select({ id: orderRatings.id }).from(orderRatings).where(eq(orderRatings.orderId, order.id)).limit(1);
    if (existing) throw new Error("Kamu sudah memberikan rating untuk pesanan ini.");
    await tx.insert(orderRatings).values({ storeId: store.id, orderId: order.id, customerEmail: email, rating: String(rating), comment: comment.trim() || null });
  });
  revalidatePath("/account/orders");
  revalidatePath("/account/orders/" + orderId);
  return { success: true };
}
