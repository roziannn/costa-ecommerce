import { and, desc, eq, ilike, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

import { db } from "@/db/client";
import { orders, paymentMethods, payments, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";

export async function GET(request: NextRequest) {
  try {
    const { store } = await requireStorePermission("store.read");
    const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
    if (query.length < 2) return NextResponse.json({ results: [] });

    const pattern = `%${query}%`;
    const [productRows, orderRows, paymentRows] = await Promise.all([
      db.select({ id: products.id, name: products.name, slug: products.slug, status: products.status })
        .from(products)
        .where(and(eq(products.storeId, store.id), or(ilike(products.name, pattern), ilike(products.slug, pattern))))
        .orderBy(desc(products.updatedAt)).limit(5),
      db.select({ id: orders.id, orderNumber: orders.orderNumber, customerEmail: orders.customerEmail, status: orders.status })
        .from(orders)
        .where(and(eq(orders.storeId, store.id), or(ilike(orders.orderNumber, pattern), ilike(orders.customerEmail, pattern))))
        .orderBy(desc(orders.createdAt)).limit(5),
      db.select({
        id: payments.id, orderNumber: orders.orderNumber, customerEmail: orders.customerEmail,
        status: payments.status, methodName: paymentMethods.name, amount: payments.amount, currencyCode: payments.currencyCode,
      })
        .from(payments)
        .innerJoin(orders, eq(payments.orderId, orders.id))
        .leftJoin(paymentMethods, eq(payments.paymentMethodId, paymentMethods.id))
        .where(and(
          eq(payments.storeId, store.id),
          or(ilike(orders.orderNumber, pattern), ilike(orders.customerEmail, pattern), ilike(payments.status, pattern), ilike(paymentMethods.name, pattern)),
        ))
        .orderBy(desc(payments.createdAt)).limit(5),
    ]);

    const results = [
      ...productRows.map((row) => ({ id: row.id, type: "product" as const, title: row.name, subtitle: `Product · ${row.status}`, href: `/admin/products?q=${encodeURIComponent(query)}` })),
      ...orderRows.map((row) => ({ id: row.id, type: "order" as const, title: row.orderNumber, subtitle: `Order · ${row.customerEmail} · ${row.status}`, href: `/admin/orders?q=${encodeURIComponent(query)}` })),
      ...paymentRows.map((row) => ({ id: row.id, type: "payment" as const, title: row.orderNumber, subtitle: `Payment · ${row.methodName ?? "Manual / direct"} · ${row.status} · ${row.amount} ${row.currencyCode}`, href: `/admin/payments?q=${encodeURIComponent(query)}` })),
    ];
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] }, { status: 401 });
  }
}
