import { and, count, desc, eq, gte, lt, sum } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  Package,
  ShoppingBag,
  ShoppingCart,
  CreditCard,
  Users,
} from "lucide-react";

import { db } from "@/db/client";
import { Card } from "@/components/ui/card";
import { normalizeAdminTableCell } from "@/components/admin/admin-data-table";
import {
  customers,
  orderItems,
  orders,
  products,
  payments,
  stores,
} from "@/db/schema";
import { DEFAULT_STORE_SLUG, requireAnyStorePermission } from "@/lib/auth/authorization";

const currency = (value: number | string | null, code = "IDR") =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: code,
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));

const compact = (value: number) =>
  new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(value);

const dateLabel = (date: Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(date);

function StatCard({
  title,
  value,
  hint,
  trend,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  hint: string;
  trend?: string;
  icon: React.ElementType;
  tone: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
          <Icon size={18} strokeWidth={1.9} />
        </span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-2">
        <p className="text-[26px] font-semibold tracking-tight text-foreground">{value}</p>
        {trend && (
          <span className="mb-1 inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <ArrowUpRight size={12} />{trend}
          </span>
        )}
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>
    </Card>
  );
}

function Panel({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={`p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {subtitle && <p className="mt-1 text-[11px] text-muted-foreground">{subtitle}</p>}
        </div>
        <button type="button" aria-label={`More options for ${title}`} className="rounded-lg px-2 py-1 text-muted-foreground hover:bg-muted">···</button>
      </div>
      {children}
    </Card>
  );
}

type DashboardSearchParams = Promise<{ startDate?: string; endDate?: string }>;

export default async function AdminDashboardPage({
  searchParams,
}: { searchParams: DashboardSearchParams }) {
  await requireAnyStorePermission(["dashboard.read", "overview.view"]);
  const params = await searchParams;
  const dateValue = (value?: string) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const parsed = new Date(value + "T00:00:00");
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };
  const [store] = await db
    .select({ id: stores.id, name: stores.name, defaultCurrency: stores.defaultCurrency })
    .from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active")))
    .limit(1);

  if (!store) {
    return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">Default store is not configured or inactive.</div>;
  }

  const today = new Date();
  const defaultEnd = new Date(today);
  defaultEnd.setHours(0, 0, 0, 0);
  const defaultStart = new Date(defaultEnd);
  defaultStart.setDate(defaultStart.getDate() - 6);
  const parsedStart = dateValue(params.startDate);
  const parsedEnd = dateValue(params.endDate);
  const validRange = parsedStart && parsedEnd && parsedStart <= parsedEnd;
  const rangeStart = validRange ? parsedStart : defaultStart;
  const rangeEnd = validRange ? parsedEnd : defaultEnd;
  const rangeEndExclusive = new Date(rangeEnd);
  rangeEndExclusive.setDate(rangeEndExclusive.getDate() + 1);
  const inputDate = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  const startDateInput = inputDate(rangeStart);
  const endDateInput = inputDate(rangeEnd);
  const rangeDays = Math.max(1, Math.floor((rangeEnd.getTime() - rangeStart.getTime()) / 86400000) + 1);
  const dateFilter = (column: AnyPgColumn) => and(gte(column, rangeStart), lt(column, rangeEndExclusive));

  const [
    [productCount],
    [orderCount],
    [customerCount],
    [revenue],
    [paymentCount],
    paymentStatusRows,
    recentOrders,
    weeklyOrders,
    weeklyOrderRows,
    statusRows,
    topItems,
  ] = await Promise.all([
    db.select({ value: count() }).from(products).where(eq(products.storeId, store.id)),
    db.select({ value: count() }).from(orders).where(and(eq(orders.storeId, store.id), dateFilter(orders.createdAt))),
    db.select({ value: count() }).from(customers).where(eq(customers.storeId, store.id)),
    db.select({ value: sum(payments.amount) }).from(payments).where(and(eq(payments.storeId, store.id), eq(payments.status, "paid"), dateFilter(payments.createdAt))),
    db.select({ value: count() }).from(payments).where(and(eq(payments.storeId, store.id), dateFilter(payments.createdAt))),
    db.select({ status: payments.status, value: count() }).from(payments).where(and(eq(payments.storeId, store.id), dateFilter(payments.createdAt))).groupBy(payments.status),
    db.select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      customerEmail: orders.customerEmail,
      status: orders.status,
      grandTotal: orders.grandTotal,
      currencyCode: orders.currencyCode,
      createdAt: orders.createdAt,
    }).from(orders).where(and(eq(orders.storeId, store.id), dateFilter(orders.createdAt))).orderBy(desc(orders.createdAt)).limit(6),
    db.select({
      amount: payments.amount,
      createdAt: payments.createdAt,
    }).from(payments).where(and(eq(payments.storeId, store.id), eq(payments.status, "paid"), dateFilter(payments.createdAt))).orderBy(payments.createdAt),
    db.select({ createdAt: orders.createdAt }).from(orders)
      .where(and(eq(orders.storeId, store.id), dateFilter(orders.createdAt)))
      .orderBy(orders.createdAt),
    db.select({ status: orders.status, value: count() }).from(orders).where(and(eq(orders.storeId, store.id), dateFilter(orders.createdAt))).groupBy(orders.status),
    db.select({
      name: orderItems.productNameSnapshot,
      sku: orderItems.skuSnapshot,
      quantity: sum(orderItems.quantity),
      revenue: sum(orderItems.lineTotal),
    }).from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(eq(orders.storeId, store.id), dateFilter(orders.createdAt)))
      .groupBy(orderItems.productNameSnapshot, orderItems.skuSnapshot)
      .orderBy(desc(sum(orderItems.quantity)))
      .limit(5),
  ]);

  const metrics = [
    { title: "Total products", value: compact(productCount.value), hint: "Products in your catalog", icon: Package, tone: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200" },
    { title: "Total orders", value: compact(orderCount.value), hint: "Orders received", icon: ShoppingBag, tone: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200" },
    { title: "Customers", value: compact(customerCount.value), hint: "Customer profiles", icon: Users, tone: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200" },
    { title: "Paid revenue", value: currency(revenue.value, store.defaultCurrency), hint: "Successfully paid transactions", icon: CircleDollarSign, tone: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200" },
    { title: "Payments", value: compact(paymentCount.value), hint: "Payment transactions recorded", icon: CreditCard, tone: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200" },
  ];

  const days = Array.from({ length: rangeDays }, (_, index) => {
    const date = new Date(rangeStart);
    date.setDate(rangeStart.getDate() + index);
    return {
      date,
      label: new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date),
      revenue: 0,
      orders: 0,
    };
  });

  for (const order of weeklyOrders) {
    const day = days.find((item) => item.date.toDateString() === order.createdAt.toDateString());
    if (day) {
      day.revenue += Number(order.amount);
    }
  }

  for (const order of weeklyOrderRows) {
    const day = days.find((item) => item.date.toDateString() === order.createdAt.toDateString());
    if (day) day.orders += 1;
  }

  const maxRevenue = Math.max(...days.map((day) => day.revenue), 1);
  const chartPoints = days.map((day, index) => ({
    x: rangeDays === 1 ? 186 : 12 + index * (348 / (rangeDays - 1)),
    y: 112 - (day.revenue / maxRevenue) * 88,
  }));
  const linePath = chartPoints.reduce((path, point, index, points) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const midpointX = (previous.x + point.x) / 2;
    return `${path} Q ${previous.x} ${previous.y} ${midpointX} ${(previous.y + point.y) / 2}${index === points.length - 1 ? ` T ${point.x} ${point.y}` : ""}`;
  }, "");
  const firstPoint = chartPoints[0];
  const lastPoint = chartPoints[chartPoints.length - 1];
  const areaPath = `${linePath} L ${lastPoint.x} 112 L ${firstPoint.x} 112 Z`;

  const totalStatus = statusRows.reduce((total, row) => total + row.value, 0);
  const statusColors: Record<string, string> = {
    pending: "#f59e0b",
    confirmed: "#5879B8",
    processing: "#8b5cf6",
    shipped: "#06b6d4",
    delivered: "#10b981",
    cancelled: "#f43f5e",
    refunded: "#94a3b8",
  };
  let statusOffset = 0;
  const statusGradient = statusRows.length
    ? statusRows.map((row) => {
        const start = statusOffset;
        statusOffset += totalStatus ? (row.value / totalStatus) * 100 : 0;
        return `${statusColors[row.status] ?? "#64748b"} ${start}% ${statusOffset}%`;
      }).join(", ")
    : "#e2e8f0 0% 100%";

  const peakDay = days.reduce((best, day) => day.orders > best.orders ? day : best, days[0]);
  const maxDayOrders = Math.max(...days.map((day) => day.orders), 1);
  const maxTopQuantity = Math.max(...topItems.map((item) => Number(item.quantity ?? 0)), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Welcome back! Here’s what’s happening with {store.name}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <details className="group relative">
            <summary className="flex h-10 cursor-pointer list-none items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-600 shadow-sm transition hover:bg-slate-50">
              <CalendarDays size={16} className="text-slate-500" />
              <span>{dateLabel(rangeStart)} – {dateLabel(rangeEnd)}</span>
              <ChevronDown size={15} className="ml-0.5 text-slate-500 transition group-open:rotate-180" />
            </summary>
            <form action="/admin" method="get" className="absolute right-0 top-12 z-30 w-[min(320px,calc(100vw-2rem))] space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
              <p className="text-sm font-semibold text-slate-900">Pilih rentang tanggal</p>
              <label className="block space-y-1.5 text-xs font-medium text-slate-600">Dari tanggal
                <input type="date" name="startDate" defaultValue={startDateInput} max={endDateInput} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-800 outline-none focus:border-slate-400"/>
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-slate-600">Sampai tanggal
                <input type="date" name="endDate" defaultValue={endDateInput} min={startDateInput} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-800 outline-none focus:border-slate-400"/>
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <a href="/admin" className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600">Reset</a>
                <button type="submit" className="h-9 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90">Terapkan</button>
              </div>
            </form>
          </details>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric) => <StatCard key={metric.title} {...metric} />)}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.9fr)]">
        <Panel title="Revenue overview" subtitle="Daily revenue from paid orders · Selected date range" className="min-w-0">
          <div className="mb-2 flex items-end justify-between">
            <div>
              <p className="text-[28px] font-semibold tracking-tight text-foreground">{currency(days.reduce((total, day) => total + day.revenue, 0), store.defaultCurrency)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Revenue in selected period</p>
            </div>
            <span className="rounded-full border border-border/70 bg-muted/50 px-3 py-1.5 text-[10px] font-medium text-muted-foreground">{rangeDays} days</span>
          </div>
          <div className="relative mt-3 h-[190px] w-full">
            <div className="absolute inset-0 flex flex-col justify-between text-[10px] text-muted-foreground">
              {[1, 0.66, 0.33, 0].map((tick) => (
                <div key={tick} className="flex items-center gap-3">
                  <span className="w-10 text-right">{compact(maxRevenue * tick)}</span>
                  <div className="h-px flex-1 bg-border/60" />
                </div>
              ))}
            </div>
            <svg viewBox="0 0 372 124" preserveAspectRatio="none" className="absolute bottom-5 left-12 h-[150px] w-[calc(100%-3rem)] overflow-visible">
              <defs>
                <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#5879B8" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#5879B8" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path d={areaPath} fill="url(#revenueFill)" />
              <path d={linePath} fill="none" stroke="#5879B8" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              {chartPoints.map((point, index) => (
                <ellipse key={index} cx={point.x} cy={point.y} rx="1.35" ry="2.6" fill="white" stroke="#5879B8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            <div className="absolute bottom-0 left-12 right-0 flex justify-between text-[10px] text-muted-foreground">
              {days.map((day) => <span key={day.label + day.date.toISOString()}>{day.label}</span>)}
            </div>
          </div>
          <div className="mt-7 border-t border-border/70 pt-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div><h3 className="text-xs font-semibold text-foreground">Daily orders</h3><p className="mt-1 text-[10px] text-muted-foreground">Order volume in selected date range</p></div>
              <div className="text-right"><p className="text-sm font-semibold tabular-nums text-foreground">{days.reduce((total, day) => total + day.orders, 0)}</p><p className="text-[10px] text-muted-foreground">Total orders</p></div>
            </div>
            <div className="flex h-[104px] items-end justify-between gap-3 px-2">
              {days.map((day) => (
                <div key={day.label + day.date.toISOString()} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-medium tabular-nums text-muted-foreground">{day.orders}</span>
                  <div className="flex h-[68px] w-full items-end justify-center">
                    <div className="w-full max-w-10 rounded-t-md bg-blue-500/80 transition-all" style={{ height: (day.orders ? Math.max((day.orders / Math.max(...days.map((item) => item.orders), 1)) * 100, 8) : 3) + "%" }} />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{day.label}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <Panel title="Order status" subtitle="Orders in selected period" className="flex flex-col">
            <div className="flex flex-1 items-center gap-5">
              <div className="relative h-32 w-32 shrink-0 rounded-full" style={{ background: `conic-gradient(${statusGradient})` }}>
                <div className="absolute inset-[15px] flex flex-col items-center justify-center rounded-full bg-card">
                  <span className="text-2xl font-semibold text-foreground">{totalStatus}</span>
                  <span className="text-[10px] text-muted-foreground">Total orders</span>
                </div>
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                {statusRows.length ? statusRows.slice(0, 5).map((row) => (
                  <div key={row.status} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-2 capitalize text-muted-foreground">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: statusColors[row.status] ?? "#64748b" }} />
                      <span className="truncate">{row.status.replaceAll("_", " ")}</span>
                    </span>
                    <span className="font-semibold text-foreground">{row.value}</span>
                  </div>
                )) : <p className="text-xs text-muted-foreground">No order data yet.</p>}
              </div>
            </div>
          </Panel>

          <Panel title="Payment status" subtitle="Payment transactions in selected period">
            <div className="space-y-3">
              {paymentStatusRows.length ? paymentStatusRows.map((row) => {
                const colors: Record<string, string> = { paid: "bg-emerald-500", pending: "bg-amber-400", failed: "bg-rose-500", expired: "bg-slate-400", refunded: "bg-violet-500", cancelled: "bg-slate-400" };
                const total = paymentStatusRows.reduce((sum, item) => sum + item.value, 0);
                return <div key={row.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="capitalize text-muted-foreground">{row.status.replaceAll("_", " ")}</span>
                    <span className="font-semibold text-foreground">{row.value}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${colors[row.status] ?? "bg-blue-500"}`} style={{ width: `${total ? (row.value / total) * 100 : 0}%` }}/></div>
                </div>;
              }) : <p className="text-xs text-muted-foreground">No payment records yet.</p>}
            </div>
          </Panel>

          <Panel title="Order activity" subtitle="Orders received each day in selected period">
            <div className="flex h-28 items-end justify-between gap-2">
              {days.map((day) => (
                <div key={day.label + day.date.toISOString()} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <div className="flex h-[86px] w-full items-end justify-center">
                    <div className={`w-full max-w-7 rounded-t-md ${day.date.toDateString() === peakDay.date.toDateString() && day.orders > 0 ? "bg-blue-600" : "bg-muted"}`} style={{ height: `${Math.max(day.orders ? (day.orders / maxDayOrders) * 100 : 5, 5)}%` }} />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{day.label}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.9fr)]">
        <Panel title="Best selling products" subtitle="Top products by quantity sold" className="min-w-0">
          {topItems.length ? (
            <>
              <div className="mb-6 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium text-muted-foreground">Product sales performance</p>
                  <span className="text-[10px] text-muted-foreground">Units sold</span>
                </div>
                {topItems.map((item, index) => {
                  const quantity = Number(item.quantity ?? 0);
                  return (
                    <div key={item.sku ?? item.name} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="min-w-0 truncate font-medium text-foreground">{item.name}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{quantity.toLocaleString("id-ID")}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full" style={{ width: (quantity / maxTopQuantity) * 100 + "%", backgroundColor: ["#5879B8", "#7B93BD", "#9AABC9", "#B4C0D4", "#CBD3DF"][index] ?? "#5879B8" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mb-3 border-t border-border/70 pt-4">
                <p className="text-[11px] font-medium text-muted-foreground">Sales breakdown</p>
              </div>
              <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground">
                    <th className="pb-3 font-medium">Product</th>
                    <th className="pb-3 font-medium">SKU</th>
                    <th className="pb-3 text-right font-medium">Sold</th>
                    <th className="pb-3 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {topItems.map((item) => (
                    <tr key={item.sku}>
                      <td className="py-3 pr-3 text-xs font-semibold text-foreground">{normalizeAdminTableCell(item.name)}</td>
                      <td className="py-3 text-[11px] text-muted-foreground">{normalizeAdminTableCell(item.sku)}</td>
                      <td className="py-3 text-right text-xs text-muted-foreground">{Number(item.quantity ?? 0).toLocaleString("id-ID")}</td>
                      <td className="py-3 text-right text-xs font-semibold text-foreground">{item.revenue == null || item.revenue === "" ? normalizeAdminTableCell(null) : currency(item.revenue, store.defaultCurrency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          ) : (
            <div className="py-10 text-center">
              <Package size={24} className="mx-auto text-slate-300" strokeWidth={1.7} />
              <p className="mt-3 text-xs font-medium text-muted-foreground">No product sales yet</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Products will appear here after orders are placed.</p>
            </div>
          )}
        </Panel>

        <Panel title="Recent orders" subtitle="Latest activity in your store">
          {recentOrders.length ? (
            <div className="space-y-3">
              {recentOrders.slice(0, 5).map((order) => (
                <div key={order.id} className="flex items-center justify-between gap-3 border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">{order.orderNumber}</p>
                    <p className="mt-1 truncate text-[10px] text-muted-foreground">{order.customerEmail}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-semibold text-foreground">{currency(order.grandTotal, order.currencyCode)}</p>
                    <p className="mt-1 text-[10px] capitalize text-muted-foreground">{order.status.replaceAll("_", " ")}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <ShoppingCart size={24} className="mx-auto text-slate-300" strokeWidth={1.7} />
              <p className="mt-3 text-xs font-medium text-muted-foreground">No orders yet</p>
              <p className="mt-1 text-[11px] text-muted-foreground">New orders will appear here.</p>
            </div>
          )}
        </Panel>
      </section>
    </div>
  );
}
