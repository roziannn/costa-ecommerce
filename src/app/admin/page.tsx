import { and, count, desc, eq, sum } from "drizzle-orm";
import { ClipboardList, Package, ShoppingCart, Users } from "lucide-react";

import { db } from "@/db/client";
import { customers, orders, products, stores } from "@/db/schema";
import { DEFAULT_STORE_SLUG } from "@/lib/auth/authorization";

function formatCurrency(value: string | null, currency = "IDR") {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));
}

function MetricCard({
  label,
  value,
  note,
  icon: Icon,
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ElementType;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100/70">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
          <Icon size={19} strokeWidth={1.7} fill="currentColor" />
        </span>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </section>
  );
}

export default async function AdminDashboardPage() {
  const [store] = await db
    .select({ id: stores.id, name: stores.name, defaultCurrency: stores.defaultCurrency })
    .from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active")))
    .limit(1);

  if (!store) {
    return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">Default store is not configured or inactive.</div>;
  }

  const [[productCount], [orderCount], [customerCount], [orderValue], recentOrders] =
    await Promise.all([
      db.select({ value: count() }).from(products).where(eq(products.storeId, store.id)),
      db.select({ value: count() }).from(orders).where(eq(orders.storeId, store.id)),
      db.select({ value: count() }).from(customers).where(eq(customers.storeId, store.id)),
      db.select({ value: sum(orders.grandTotal) }).from(orders).where(eq(orders.storeId, store.id)),
      db.select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        customerEmail: orders.customerEmail,
        status: orders.status,
        grandTotal: orders.grandTotal,
        currencyCode: orders.currencyCode,
        createdAt: orders.createdAt,
      }).from(orders).where(eq(orders.storeId, store.id)).orderBy(desc(orders.createdAt)).limit(6),
    ]);

  const metrics = [
    { label: "Total products", value: productCount.value.toLocaleString("id-ID"), note: "Products in your catalog", icon: Package },
    { label: "Total orders", value: orderCount.value.toLocaleString("id-ID"), note: "Orders received", icon: ShoppingCart },
    { label: "Customers", value: customerCount.value.toLocaleString("id-ID"), note: "Customer profiles", icon: Users },
    { label: "Order value", value: formatCurrency(orderValue.value, store.defaultCurrency), note: "Total order value recorded", icon: ClipboardList },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">Dashboard</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Good day, welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Here is what is happening with {store.name}.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs text-slate-500">
          <span className="font-medium text-slate-700">Store:</span> {store.name}
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-100/70">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Recent orders</h2>
            <p className="mt-1 text-xs text-slate-500">The latest orders placed in your store</p>
          </div>
          <span className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">Last 6 orders</span>
        </div>
        {recentOrders.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 text-slate-400"><ShoppingCart size={20} fill="currentColor" /></div>
            <p className="mt-3 text-sm font-medium text-slate-800">No orders yet</p>
            <p className="mt-1 text-xs text-slate-500">New customer orders will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50/80 text-xs text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Order</th>
                  <th className="px-6 py-3 font-medium">Customer</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="text-slate-600">
                    <td className="px-6 py-4 font-semibold text-slate-900">{order.orderNumber}</td>
                    <td className="px-6 py-4">{order.customerEmail}</td>
                    <td className="px-6 py-4">{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(order.createdAt)}</td>
                    <td className="px-6 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">{order.status.replaceAll("_", " ")}</span></td>
                    <td className="px-6 py-4 text-right font-medium text-slate-900">{formatCurrency(order.grandTotal, order.currencyCode)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
