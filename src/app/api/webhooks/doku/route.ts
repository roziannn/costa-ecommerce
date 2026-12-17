import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db/client";
import {
  orderStatusHistories,
  orders,
  paymentTransactions,
  payments,
} from "@/db/schema";
import { verifyDokuNotification } from "@/lib/payments/doku";

export const runtime = "nodejs";

type DokuNotification = {
  order?: { invoice_number?: string; amount?: string | number };
  transaction?: {
    status?: string;
    original_request_id?: string;
    date?: string;
    transaction_id?: string;
  };
};

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const validSignature = (() => {
    try {
      return verifyDokuNotification({
        rawBody,
        requestId: request.headers.get("request-id"),
        requestTimestamp: request.headers.get("request-timestamp"),
        signature: request.headers.get("signature"),
        requestTarget: request.nextUrl.pathname,
      });
    } catch {
      return false;
    }
  })();

  if (!validSignature) {
    return NextResponse.json({ message: "Invalid DOKU signature." }, { status: 401 });
  }

  let notification: DokuNotification;
  try {
    notification = JSON.parse(rawBody) as DokuNotification;
  } catch {
    return NextResponse.json({ message: "Invalid notification payload." }, { status: 400 });
  }

  const invoiceNumber = notification.order?.invoice_number;
  const amount = Number(notification.order?.amount);
  const transactionStatus = String(notification.transaction?.status ?? "").toUpperCase();

  if (!invoiceNumber || !Number.isSafeInteger(amount) || amount < 1 || !transactionStatus) {
    return NextResponse.json({ message: "Incomplete notification payload." }, { status: 400 });
  }

  const [record] = await db
    .select({
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      orderStatus: orders.status,
      orderTotal: orders.grandTotal,
      paymentId: payments.id,
      paymentStatus: payments.status,
      paymentAmount: payments.amount,
    })
    .from(orders)
    .innerJoin(payments, eq(payments.orderId, orders.id))
    .where(eq(orders.orderNumber, invoiceNumber))
    .limit(1);

  if (!record) {
    return NextResponse.json({ message: "Order not found." }, { status: 404 });
  }

  if (Math.round(Number(record.paymentAmount)) !== amount
    || Math.round(Number(record.orderTotal)) !== amount) {
    return NextResponse.json({ message: "Notification amount mismatch." }, { status: 409 });
  }

  const isPaid = transactionStatus === "SUCCESS";
  const isFailed = ["FAILED", "EXPIRED", "CANCELLED", "VOIDED"].includes(transactionStatus);
  if (!isPaid && !isFailed) {
    return NextResponse.json({ message: "Notification acknowledged; payment remains pending." });
  }

  if (record.paymentStatus === "paid" || record.paymentStatus === "success") {
    return NextResponse.json({ message: "Payment already confirmed." });
  }

  if (record.paymentStatus !== "pending") {
    return NextResponse.json({ message: "Payment is no longer pending." });
  }

  const nextPaymentStatus = isPaid ? "paid" : "failed";
  const nextOrderStatus = isPaid ? "paid" : "payment_failed";
  const now = new Date();

  await db.transaction(async (tx) => {
    const [updatedPayment] = await tx.update(payments).set({
      status: nextPaymentStatus,
      paidAt: isPaid ? now : null,
      updatedAt: now,
    }).where(and(eq(payments.id, record.paymentId), eq(payments.status, "pending")))
      .returning({ id: payments.id });

    if (!updatedPayment) return;

    await tx.update(orders).set({
      status: nextOrderStatus,
      updatedAt: now,
    }).where(and(eq(orders.id, record.orderId), eq(orders.status, "pending")));

    await tx.insert(orderStatusHistories).values({
      orderId: record.orderId,
      fromStatus: record.orderStatus,
      toStatus: nextOrderStatus,
      note: `DOKU payment notification: ${transactionStatus}`,
    });

    await tx.update(paymentTransactions).set({
      status: nextPaymentStatus,
      providerTransactionId: notification.transaction?.transaction_id
        ?? notification.transaction?.original_request_id
        ?? null,
      rawResponse: notification as unknown as Record<string, unknown>,
    }).where(eq(paymentTransactions.paymentId, record.paymentId));
  });

  return NextResponse.json({ message: "Notification processed." });
}
