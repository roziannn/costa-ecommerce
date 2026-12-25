import "server-only";

import { and, eq } from "drizzle-orm";

import { db } from "@/db/client";
import { orderAddresses, orders, orderEmailNotifications } from "@/db/schema";
import { sendBrevoEmail } from "@/lib/email/brevo";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type OrderEmailEvent =
  | "payment_succeeded"
  | "payment_failed"
  | "order_shipped"
  | "order_cancelled"
  | "refund_processing"
  | "refund_completed"
  | "refund_failed";

type QueueOrderEmailInput = {
  storeId: string;
  orderId: string;
  recipientEmail: string;
  eventCode: OrderEmailEvent;
  idempotencyKey: string;
  payload?: Record<string, unknown>;
};

type EmailPayload = {
  reason?: string;
  courierName?: string;
  serviceName?: string;
  trackingNumber?: string;
  refundAmount?: string | number;
  refundCurrencyCode?: string;
  providerRefundId?: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] ?? char);
}

function money(amount: string | number, currencyCode: string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: currencyCode || "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function buildEmail(input: {
  eventCode: OrderEmailEvent;
  orderNumber: string;
  amount: string;
  currencyCode: string;
  customerName: string;
  orderUrl: string | null;
  payload: EmailPayload;
}) {
  const amount = money(input.amount, input.currencyCode);
  const refundAmount = input.payload.refundAmount == null
    ? amount
    : money(input.payload.refundAmount, input.payload.refundCurrencyCode || input.currencyCode);

  const content: Record<OrderEmailEvent, { subject: string; heading: string; message: string }> = {
    payment_succeeded: {
      subject: `Pembayaran pesanan #${input.orderNumber} berhasil`,
      heading: "Pembayaran berhasil diterima",
      message: `Pembayaran sebesar ${amount} untuk pesanan kamu sudah berhasil kami terima.`,
    },
    payment_failed: {
      subject: `Pembayaran pesanan #${input.orderNumber} belum berhasil`,
      heading: "Pembayaran belum berhasil",
      message: `Pembayaran untuk pesanan kamu belum berhasil diproses. Silakan buka detail pesanan untuk memeriksa status dan langkah selanjutnya.`,
    },
    order_shipped: {
      subject: `Pesanan #${input.orderNumber} sudah dikirim`,
      heading: "Pesanan kamu sudah dikirim",
      message: "Pesanan sudah diserahkan kepada kurir dan sedang dalam perjalanan.",
    },
    order_cancelled: {
      subject: `Pesanan #${input.orderNumber} dibatalkan`,
      heading: "Pesanan dibatalkan",
      message: "Pesanan kamu telah dibatalkan. Permintaan pengembalian dana penuh sudah dicatat dan akan diproses sesuai prosedur penyedia pembayaran.",
    },
    refund_processing: {
      subject: `Refund pesanan #${input.orderNumber} sedang diproses`,
      heading: "Refund sedang diproses",
      message: `Permintaan pengembalian dana sebesar ${refundAmount} sedang diproses.`,
    },
    refund_completed: {
      subject: `Refund pesanan #${input.orderNumber} selesai`,
      heading: "Refund telah dikonfirmasi selesai",
      message: `Pengembalian dana sebesar ${refundAmount} telah ditandai selesai.`,
    },
    refund_failed: {
      subject: `Refund pesanan #${input.orderNumber} mengalami kendala`,
      heading: "Proses refund mengalami kendala",
      message: `Pengembalian dana sebesar ${refundAmount} belum berhasil diproses. Tim kami akan menindaklanjutinya.`,
    },
  };

  const template = content[input.eventCode];
  const details: string[] = [];
  if (input.payload.reason) details.push(`Alasan: ${input.payload.reason}`);
  if (input.eventCode === "order_shipped") {
    if (input.payload.courierName) details.push(`Kurir: ${input.payload.courierName}`);
    if (input.payload.serviceName) details.push(`Layanan: ${input.payload.serviceName}`);
    if (input.payload.trackingNumber) details.push(`Nomor resi: ${input.payload.trackingNumber}`);
  }
  if (input.payload.providerRefundId) details.push(`Referensi refund: ${input.payload.providerRefundId}`);

  const safeName = escapeHtml(input.customerName || "Pelanggan Costa");
  const safeOrder = escapeHtml(input.orderNumber);
  const safeHeading = escapeHtml(template.heading);
  const safeMessage = escapeHtml(template.message);
  const safeDetails = details.map((detail) => `<p style="margin:8px 0;color:#525252;font-size:13px;line-height:1.6">${escapeHtml(detail)}</p>`).join("");
  const action = input.orderUrl
    ? `<p style="margin:28px 0"><a href="${escapeHtml(input.orderUrl)}" style="background:#171717;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-size:13px;font-weight:600">Lihat detail pesanan</a></p>`
    : "";
  const htmlContent = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:28px 20px;color:#171717"><p style="font-size:22px;font-weight:800;letter-spacing:-1px">costa</p><h2 style="margin:28px 0 12px;font-size:21px">${safeHeading}</h2><p style="font-size:14px;line-height:1.7">Halo ${safeName},</p><p style="font-size:14px;line-height:1.7">${safeMessage}</p><div style="margin:20px 0;padding:16px;border:1px solid #e5e5e5;border-radius:12px"><p style="margin:0 0 8px;color:#737373;font-size:11px;text-transform:uppercase">Nomor pesanan</p><p style="margin:0;font-size:15px;font-weight:700">#${safeOrder}</p><p style="margin:8px 0 0;color:#737373;font-size:11px;text-transform:uppercase">Total pesanan</p><p style="margin:4px 0 0;font-size:15px;font-weight:700">${escapeHtml(amount)}</p></div>${safeDetails}${action}<p style="margin-top:32px;color:#737373;font-size:12px;line-height:1.6">Terima kasih telah berbelanja di Costa.</p></div>`;
  const textContent = [
    `Halo ${input.customerName || "Pelanggan Costa"},`,
    template.heading,
    template.message,
    `Nomor pesanan: #${input.orderNumber}`,
    `Total pesanan: ${amount}`,
    ...details,
    input.orderUrl ? `Lihat detail pesanan: ${input.orderUrl}` : "",
    "Terima kasih telah berbelanja di Costa.",
  ].filter(Boolean).join("\n\n");

  return { subject: template.subject, htmlContent, textContent };
}

/** Add an email to the transactional outbox inside the order/payment transaction. */
export async function queueOrderEmailNotification(tx: Transaction, input: QueueOrderEmailInput) {
  const [notification] = await tx.insert(orderEmailNotifications).values({
    storeId: input.storeId,
    orderId: input.orderId,
    channel: "email",
    eventCode: input.eventCode,
    recipientEmail: input.recipientEmail.trim().toLowerCase(),
    idempotencyKey: input.idempotencyKey,
    payload: input.payload ?? {},
    status: "queued",
  }).onConflictDoNothing({ target: orderEmailNotifications.idempotencyKey })
    .returning({ id: orderEmailNotifications.id });
  return notification?.id ?? null;
}

/**
 * Delivers one queued outbox record via Brevo. Delivery failures are recorded
 * but never roll back the already-committed payment or order operation.
 */
export async function dispatchOrderEmailNotification(notificationId: string) {
  const [job] = await db.select().from(orderEmailNotifications)
    .where(eq(orderEmailNotifications.id, notificationId)).limit(1);
  if (!job || job.status !== "queued") return;

  const now = new Date();
  const [claimed] = await db.update(orderEmailNotifications).set({
    status: "sending",
    attemptCount: job.attemptCount + 1,
    lastAttemptAt: now,
    errorMessage: null,
    updatedAt: now,
  }).where(and(
    eq(orderEmailNotifications.id, notificationId),
    eq(orderEmailNotifications.status, "queued"),
  )).returning({ id: orderEmailNotifications.id });
  if (!claimed) return;

  try {
    const [order] = await db.select({
      orderNumber: orders.orderNumber,
      amount: orders.grandTotal,
      currencyCode: orders.currencyCode,
      customerName: orderAddresses.recipientName,
    }).from(orders).leftJoin(orderAddresses, and(
      eq(orderAddresses.orderId, orders.id),
      eq(orderAddresses.addressType, "shipping"),
    )).where(eq(orders.id, job.orderId)).limit(1);

    if (!order) throw new Error("Order notification source was not found.");

    const payload = (job.payload ?? {}) as EmailPayload;
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim();
    const orderUrl = baseUrl ? new URL(`/account/orders/${job.orderId}`, baseUrl).toString() : null;
    const email = buildEmail({
      eventCode: job.eventCode as OrderEmailEvent,
      orderNumber: order.orderNumber,
      amount: order.amount,
      currencyCode: order.currencyCode,
      customerName: order.customerName ?? "Pelanggan Costa",
      orderUrl,
      payload,
    });
    const response = await sendBrevoEmail({
      to: { email: job.recipientEmail, name: order.customerName ?? undefined },
      ...email,
    });

    await db.update(orderEmailNotifications).set({
      status: "sent",
      providerMessageId: response.messageId ?? null,
      sentAt: new Date(),
      errorMessage: null,
      updatedAt: new Date(),
    }).where(eq(orderEmailNotifications.id, notificationId));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email delivery error.";
    await db.update(orderEmailNotifications).set({
      status: "failed",
      errorMessage: message.slice(0, 1500),
      updatedAt: new Date(),
    }).where(eq(orderEmailNotifications.id, notificationId));
  }
}
