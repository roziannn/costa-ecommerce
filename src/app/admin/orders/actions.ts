"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { orderStatusHistories, orders, paymentTransactions, payments, refunds, shipmentTrackingHistories, shipments, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { releaseOrderVoucher, restockCancelledOrder } from "@/lib/orders/transaction-inventory";
import { dispatchOrderEmailNotification, queueOrderEmailNotification } from "@/lib/notifications/order-email";

const transitions: Record<string, string[]> = {
  paid: ["processing"],
  processing: ["shipped"],
};

async function getOrderAdminContext() {
  const { userId } = await auth();
  if (userId) {
    const access = await requireStorePermission("payments.manage");
    return { storeId: access.store.id, actorUserId: access.user.id };
  }
  if (!(await getDemoAdminSession())) throw new Error("Unauthorized.");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return { storeId: store.id, actorUserId: null };
}

function revalidateOrderPages(orderId?: string) {
  revalidatePath("/admin/orders");
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  revalidatePath("/account/orders");
  if (orderId) revalidatePath("/account/orders/" + orderId);
}

export async function updateOrderStatus(formData: FormData) {
  const orderId = String(formData.get("orderId") ?? "");
  const nextStatus = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  const trackingNumber = String(formData.get("trackingNumber") ?? "").trim();
  const courierName = String(formData.get("courierName") ?? "").trim().slice(0, 120);
  const serviceName = String(formData.get("serviceName") ?? "").trim().slice(0, 120);
  const packageChecked = formData.get("packageChecked") === "yes";
  const addressChecked = formData.get("addressChecked") === "yes";
  if (nextStatus === "shipped" && (!trackingNumber || trackingNumber.length > 120 || !courierName || !packageChecked || !addressChecked)) {
    throw new Error("Lengkapi checklist paket, checklist alamat, nama kurir, dan nomor resi sebelum mengirim pesanan.");
  }
  if (!orderId || !Object.values(transitions).some((values) => values.includes(nextStatus))) {
    throw new Error("Invalid order status update.");
  }

  const { storeId, actorUserId } = await getOrderAdminContext();

  const notificationId = await db.transaction(async (tx) => {
    const [order] = await tx.select({
      id: orders.id, status: orders.status, orderNumber: orders.orderNumber,
      customerEmail: orders.customerEmail, shippingTotal: orders.shippingTotal, currencyCode: orders.currencyCode,
    })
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

    if (nextStatus === "shipped") {
      const shippedAt = new Date();
      const [existingShipment] = await tx.select({ id: shipments.id })
        .from(shipments).where(eq(shipments.orderId, order.id)).limit(1);

      let shipmentId = existingShipment?.id;
      if (shipmentId) {
        await tx.update(shipments).set({
          trackingNumber,
          status: "shipped",
          shippedAt,
          updatedAt: shippedAt,
        }).where(eq(shipments.id, shipmentId));
      } else {
        const [createdShipment] = await tx.insert(shipments).values({
          storeId,
          orderId: order.id,
          courierNameSnapshot: courierName,
          serviceNameSnapshot: serviceName || null,
          shippingCost: order.shippingTotal,
          currencyCode: order.currencyCode,
          trackingNumber,
          status: "shipped",
          shippedAt,
        }).returning({ id: shipments.id });
        shipmentId = createdShipment.id;
      }

      await tx.insert(shipmentTrackingHistories).values({
        shipmentId,
        status: "shipped",
        description: `Pesanan dikirim melalui ${courierName}. Nomor resi: ${trackingNumber}. Kelengkapan paket dan alamat penerima telah diperiksa.`,
      });
    }

    const statusNote = nextStatus === "shipped"
      ? `Paket dikirim melalui ${courierName}. Nomor resi: ${trackingNumber}. Checklist kelengkapan paket dan alamat penerima telah dikonfirmasi.${note ? ` Catatan: ${note}` : ""}`
      : note || "Updated by store owner.";

    await tx.insert(orderStatusHistories).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: nextStatus,
      note: statusNote,
      actorUserId,
    });

    if (nextStatus === "shipped") {
      return queueOrderEmailNotification(tx, {
        storeId,
        orderId: order.id,
        recipientEmail: order.customerEmail,
        eventCode: "order_shipped",
        idempotencyKey: `${order.id}:order_shipped`,
        payload: { courierName, serviceName, trackingNumber },
      });
    }
    return null;
  });

  if (notificationId) await dispatchOrderEmailNotification(notificationId);
  revalidateOrderPages(orderId);
}

/**
 * Cancels a paid order before dispatch, creates a full-refund request, and
 * restores sold inventory in the same database transaction.
 */
export async function cancelOrderAndRequestRefund(formData: FormData) {
  const orderId = String(formData.get("orderId") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (!orderId || reason.length < 3) {
    throw new Error("Pilih pesanan yang valid dan isi alasan pembatalan minimal 3 karakter.");
  }

  const { storeId, actorUserId } = await getOrderAdminContext();
  const notificationId = await db.transaction(async (tx) => {
    const [order] = await tx.select({
      id: orders.id,
      status: orders.status,
      orderNumber: orders.orderNumber,
      customerEmail: orders.customerEmail,
    }).from(orders).where(and(
      eq(orders.id, orderId),
      eq(orders.storeId, storeId),
    )).for("update").limit(1);

    if (!order || !["paid", "processing"].includes(order.status)) {
      throw new Error("Hanya pesanan lunas yang belum dikirim yang dapat dibatalkan.");
    }

    const [payment] = await tx.select({
      id: payments.id,
      status: payments.status,
      amount: payments.amount,
      currencyCode: payments.currencyCode,
    }).from(payments).where(and(
      eq(payments.orderId, order.id),
      eq(payments.storeId, storeId),
    )).for("update").limit(1);

    if (!payment || payment.status !== "paid" || Number(payment.amount) <= 0) {
      throw new Error("Pembayaran pesanan tidak berstatus lunas. Refund tidak dapat diajukan.");
    }

    const [shipment] = await tx.select({
      id: shipments.id,
      status: shipments.status,
    }).from(shipments).where(eq(shipments.orderId, order.id)).for("update").limit(1);

    if (shipment && shipment.status !== "pending") {
      throw new Error("Pesanan sudah diproses oleh kurir. Pembatalan dari halaman ini tidak diizinkan.");
    }

    const [existingRefund] = await tx.select({ id: refunds.id })
      .from(refunds).where(eq(refunds.paymentId, payment.id)).limit(1);
    if (existingRefund) {
      throw new Error("Refund untuk pembayaran ini sudah pernah dibuat. Periksa status refund terlebih dahulu.");
    }

    const now = new Date();
    const [updatedOrder] = await tx.update(orders).set({
      status: "cancelled",
      updatedAt: now,
    }).where(and(
      eq(orders.id, order.id),
      eq(orders.status, order.status),
    )).returning({ id: orders.id });
    if (!updatedOrder) throw new Error("Status pesanan berubah. Muat ulang halaman.");

    await restockCancelledOrder(tx, storeId, order.id);
    await releaseOrderVoucher(tx, order.id);

    await tx.insert(refunds).values({
      paymentId: payment.id,
      amount: payment.amount,
      currencyCode: payment.currencyCode,
      status: "requested",
      reason: `Pembatalan pesanan ${order.orderNumber}: ${reason}`,
    });

    await tx.update(payments).set({
      status: "refund_pending",
      updatedAt: now,
    }).where(and(eq(payments.id, payment.id), eq(payments.status, "paid")));
    await tx.update(paymentTransactions).set({ status: "refund_pending" })
      .where(eq(paymentTransactions.paymentId, payment.id));

    if (shipment) {
      await tx.update(shipments).set({
        status: "cancelled",
        updatedAt: now,
      }).where(eq(shipments.id, shipment.id));
      await tx.insert(shipmentTrackingHistories).values({
        shipmentId: shipment.id,
        status: "cancelled",
        description: "Pengiriman dibatalkan karena pesanan dibatalkan sebelum diserahkan kepada kurir.",
      });
    }

    await tx.insert(orderStatusHistories).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: "cancelled",
      note: `Pesanan dibatalkan oleh admin. Stok dikembalikan dan refund penuh diajukan. Alasan: ${reason}`,
      actorUserId,
    });

    return queueOrderEmailNotification(tx, {
      storeId,
      orderId: order.id,
      recipientEmail: order.customerEmail,
      eventCode: "order_cancelled",
      idempotencyKey: `${order.id}:order_cancelled`,
      payload: { reason },
    });
  });

  if (notificationId) await dispatchOrderEmailNotification(notificationId);
  revalidateOrderPages(orderId);
}

/**
 * Tracks the manual DOKU refund workflow. The actual disbursement must be
 * completed in DOKU Back Office before an admin marks it as refunded here.
 */
export async function updateRefundStatus(formData: FormData) {
  const refundId = String(formData.get("refundId") ?? "").trim();
  const nextStatus = String(formData.get("status") ?? "").trim();
  const providerRefundId = String(formData.get("providerRefundId") ?? "").trim().slice(0, 180);
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);

  if (!refundId || !["processing", "refunded", "failed"].includes(nextStatus)) {
    throw new Error("Data refund tidak valid.");
  }
  if (nextStatus === "refunded" && providerRefundId.length < 3) {
    throw new Error("Masukkan nomor referensi atau bukti refund DOKU sebelum menandai refund selesai.");
  }

  const { storeId, actorUserId } = await getOrderAdminContext();
  const result = await db.transaction(async (tx) => {
    const [refund] = await tx.select({
      id: refunds.id,
      status: refunds.status,
      paymentId: refunds.paymentId,
      providerRefundId: refunds.providerRefundId,
      orderId: orders.id,
      orderStatus: orders.status,
      customerEmail: orders.customerEmail,
      refundAmount: refunds.amount,
      currencyCode: refunds.currencyCode,
      reason: refunds.reason,
    }).from(refunds)
      .innerJoin(payments, eq(payments.id, refunds.paymentId))
      .innerJoin(orders, eq(orders.id, payments.orderId))
      .where(and(eq(refunds.id, refundId), eq(orders.storeId, storeId)))
      .for("update")
      .limit(1);

    if (!refund || refund.orderStatus !== "cancelled") {
      throw new Error("Data refund tidak ditemukan untuk toko ini.");
    }

    const allowed =
      (refund.status === "requested" && ["processing", "failed"].includes(nextStatus))
      || (refund.status === "processing" && ["refunded", "failed"].includes(nextStatus))
      || (refund.status === "failed" && nextStatus === "processing");
    if (!allowed) throw new Error("Perubahan status refund tidak diizinkan.");

    const now = new Date();
    await tx.update(refunds).set({
      status: nextStatus,
      providerRefundId: providerRefundId || refund.providerRefundId,
      updatedAt: now,
    }).where(and(eq(refunds.id, refund.id), eq(refunds.status, refund.status)));

    const paymentStatus = nextStatus === "refunded"
      ? "refunded"
      : nextStatus === "failed"
        ? "refund_failed"
        : "refund_pending";
    await tx.update(payments).set({
      status: paymentStatus,
      updatedAt: now,
    }).where(eq(payments.id, refund.paymentId));
    await tx.update(paymentTransactions).set({ status: paymentStatus })
      .where(eq(paymentTransactions.paymentId, refund.paymentId));

    await tx.insert(orderStatusHistories).values({
      orderId: refund.orderId,
      fromStatus: "cancelled",
      toStatus: "cancelled",
      note: `Status refund diperbarui menjadi ${nextStatus}.${providerRefundId ? ` Referensi: ${providerRefundId}.` : ""}${note ? ` Catatan: ${note}` : ""}`,
      actorUserId,
    });

    const eventCode = nextStatus === "processing"
      ? "refund_processing"
      : nextStatus === "refunded"
        ? "refund_completed"
        : "refund_failed";
    const notificationId = await queueOrderEmailNotification(tx, {
      storeId,
      orderId: refund.orderId,
      recipientEmail: refund.customerEmail,
      eventCode,
      idempotencyKey: `${refund.orderId}:refund:${refund.id}:${nextStatus}:${now.getTime()}`,
      payload: {
        refundAmount: refund.refundAmount,
        refundCurrencyCode: refund.currencyCode,
        reason: refund.reason ?? "",
        providerRefundId: providerRefundId || refund.providerRefundId || "",
      },
    });

    return { orderId: refund.orderId, notificationId };
  });

  if (result.notificationId) await dispatchOrderEmailNotification(result.notificationId);
  revalidateOrderPages(result.orderId);
}
