import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { CheckCircle2, PackageCheck, Truck, ClipboardList } from "lucide-react";

import { db } from "@/db/client";
import { orderAddresses, orderItems, orders, payments, refunds, shipments, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";
import { updateOrderStatus } from "./actions";
import CopyOrderNumber from "./copy-order-number";
import ShippingConfirmModal from "./shipping-confirm-modal";
import CancelOrderModal from "./cancel-order-modal";
import RefundManagementModal from "./refund-management-modal";

type SearchParams = Promise<{ status?: string; page?: string; q?: string }>;
type OrderRow = {
  id: string;
  orderNumber: string;
  customerEmail: string;
  recipientName: string | null;
  city: string | null;
  status: string;
  paymentStatus: string;
  grandTotal: string;
  currencyCode: string;
  itemSummary: string;
  courierName: string | null;
  serviceName: string | null;
  refundId: string | null;
  refundStatus: string | null;
  refundAmount: string | null;
  refundProviderId: string | null;
  refundReason: string | null;
  createdAt: Date;
};

const money = (amount: string | number, currency: string) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);
const dateTime = (value: Date) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(value);

function statusVariant(status: string): "success" | "warning" | "destructive" | "secondary" {
  if (["paid", "completed", "refunded"].includes(status)) return "success";
  if (["pending", "processing", "shipped", "refund_pending"].includes(status)) return "warning";
  if (["payment_failed", "cancelled", "refund_failed"].includes(status)) return "destructive";
  return "secondary";
}

async function getStoreId() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("payments.manage")).store.id;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store.id;
}

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const [storeId, params] = await Promise.all([getStoreId(), searchParams]);
  const pageSize = 10;
  const page = Math.max(1, Number(params.page) || 1);
  const query = params.q?.trim() ?? "";
  const allowedStatuses = ["pending", "paid", "processing", "shipped", "completed", "payment_failed", "cancelled"];
  const status = allowedStatuses.includes(params.status ?? "") ? params.status! : "";
  const filters = [eq(orders.storeId, storeId)];
  if (status) filters.push(eq(orders.status, status));
  if (query) filters.push(or(ilike(orders.orderNumber, `%${query}%`), ilike(orders.customerEmail, `%${query}%`))!);

  const [summaryRows, countRows, rawRows] = await Promise.all([
    db.select({
      total: count(),
      awaitingPayment: sql<number>`count(*) filter (where ${orders.status} = 'pending')`,
      toProcess: sql<number>`count(*) filter (where ${orders.status} = 'paid')`,
      processing: sql<number>`count(*) filter (where ${orders.status} = 'processing')`,
      completed: sql<number>`count(*) filter (where ${orders.status} = 'completed')`,
    }).from(orders).where(eq(orders.storeId, storeId)),
    db.select({ value: count() }).from(orders).where(and(...filters)),
    db.select({
      id: orders.id, orderNumber: orders.orderNumber, customerEmail: orders.customerEmail,
      status: orders.status, grandTotal: orders.grandTotal, currencyCode: orders.currencyCode,
      createdAt: orders.createdAt, paymentStatus: payments.status,
      recipientName: orderAddresses.recipientName, city: orderAddresses.city,
      courierName: shipments.courierNameSnapshot, serviceName: shipments.serviceNameSnapshot,
      refundId: refunds.id, refundStatus: refunds.status, refundAmount: refunds.amount,
      refundProviderId: refunds.providerRefundId,
      refundReason: refunds.reason,
      itemSummary: sql<string>`coalesce(string_agg(${orderItems.productNameSnapshot} || ' × ' || ${orderItems.quantity}, ', '), '—')`,
    }).from(orders)
      .leftJoin(payments, eq(payments.orderId, orders.id))
      .leftJoin(refunds, eq(refunds.paymentId, payments.id))
      .leftJoin(shipments, eq(shipments.orderId, orders.id))
      .leftJoin(orderAddresses, and(eq(orderAddresses.orderId, orders.id), eq(orderAddresses.addressType, "shipping")))
      .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(and(...filters))
      .groupBy(orders.id, payments.status, shipments.courierNameSnapshot, shipments.serviceNameSnapshot, orderAddresses.recipientName, orderAddresses.city, refunds.id, refunds.status, refunds.amount, refunds.providerRefundId, refunds.reason)
      .orderBy(desc(orders.createdAt)).limit(pageSize).offset((page - 1) * pageSize),
  ]);

  const summary = summaryRows[0];
  const totalCount = countRows[0]?.value ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const rows: OrderRow[] = rawRows.map((row) => ({
    ...row,
    recipientName: row.recipientName ?? null,
    city: row.city ?? null,
    paymentStatus: row.paymentStatus ?? "unpaid",
    courierName: row.courierName ?? null,
    serviceName: row.serviceName ?? null,
    refundId: row.refundId ?? null,
    refundStatus: row.refundStatus ?? null,
    refundAmount: row.refundAmount ?? null,
    refundProviderId: row.refundProviderId ?? null,
    refundReason: row.refundReason ?? null,
  }));

  const columns: AdminTableColumn<OrderRow>[] = [
    { key: "order", header: "Order", render: (row) => <div><CopyOrderNumber value={row.orderNumber} /><p className="mt-0.5 text-xs text-muted-foreground">{row.customerEmail}</p></div> },
    { key: "items", header: "Items", render: (row) => <span className="block max-w-[220px] truncate text-xs text-muted-foreground" title={row.itemSummary}>{row.itemSummary}</span> },
    { key: "customer", header: "Ship to", render: (row) => <div><p className="text-sm text-foreground">{row.recipientName || "—"}</p><p className="text-xs text-muted-foreground">{row.city || "—"}</p></div> },
    { key: "total", header: "Total", render: (row) => <span className="font-medium tabular-nums text-foreground">{money(row.grandTotal, row.currencyCode)}</span> },
    { key: "payment", header: "Payment", render: (row) => <Badge variant={statusVariant(row.paymentStatus)} className="capitalize">{({ refund_pending: "refund pending", refund_failed: "refund failed", refunded: "refunded" } as Record<string, string>)[row.paymentStatus] ?? row.paymentStatus.replaceAll("_", " ")}</Badge> },
    { key: "status", header: "Order status", render: (row) => <Badge variant={row.status === "paid" ? "warning" : statusVariant(row.status)} className={row.status === "paid" ? "" : "capitalize"}>{row.status === "paid" ? "Menunggu pengiriman" : row.status.replaceAll("_", " ")}</Badge> },
    { key: "refund", header: "Refund", render: (row) => row.refundStatus ? <Badge variant={row.refundStatus === "refunded" ? "success" : row.refundStatus === "failed" ? "destructive" : "warning"} className="capitalize">{({ requested: "requested", processing: "processing", refunded: "refunded", failed: "failed" } as Record<string, string>)[row.refundStatus] ?? row.refundStatus}</Badge> : <span className="text-xs text-muted-foreground">—</span> },
    { key: "created", header: "Order date", render: (row) => <span className="whitespace-nowrap text-xs text-muted-foreground">{dateTime(row.createdAt)}</span> },
    { key: "action", header: "Owner action", render: (row) => {
      if (row.status === "cancelled" && row.refundId && row.refundStatus) {
        return <RefundManagementModal refundId={row.refundId} status={row.refundStatus} amount={row.refundAmount ?? row.grandTotal} currencyCode={row.currencyCode} providerRefundId={row.refundProviderId} reason={row.refundReason}/>;
      }
      if (row.status === "cancelled" && !row.refundId) {
        return <span className="text-xs text-muted-foreground">Refund perlu ditinjau manual</span>;
      }
      if (row.status === "shipped") return <span className="text-xs text-muted-foreground">Awaiting customer confirmation</span>;
      if (row.paymentStatus !== "paid") return <span className="text-xs text-muted-foreground">No action</span>;

      const next: Record<string, { value: string; label: string }> = {
        paid: { value: "processing", label: "Start processing" },
      };
      const action = next[row.status];
      return <div className="flex flex-wrap items-center gap-2">
        {row.status === "processing"
          ? <ShippingConfirmModal orderId={row.id} courierName={row.courierName} serviceName={row.serviceName}/>
          : action
            ? <form action={updateOrderStatus}><input type="hidden" name="orderId" value={row.id}/><input type="hidden" name="status" value={action.value}/><button className="whitespace-nowrap rounded-md bg-foreground px-3 py-2 text-[11px] font-medium text-background hover:opacity-90">{action.label}</button></form>
            : null}
        {(row.status === "paid" || row.status === "processing") && <CancelOrderModal orderId={row.id} orderNumber={row.orderNumber}/>}
      </div>;
    }},
  ];

  const stats = [
    { label: "All orders", value: summary?.total ?? 0, detail: "Orders received", icon: ClipboardList },
    { label: "Awaiting payment", value: summary?.awaitingPayment ?? 0, detail: "Not paid yet", icon: ClipboardList },
    { label: "Ready to process", value: summary?.toProcess ?? 0, detail: "Paid and awaiting owner", icon: PackageCheck },
    { label: "Processing", value: summary?.processing ?? 0, detail: "Being prepared", icon: Truck },
    { label: "Completed", value: summary?.completed ?? 0, detail: "Fulfilled orders", icon: CheckCircle2 },
  ];

  return <div className="space-y-6">
    <div><h1 className="text-xl font-semibold tracking-tight text-foreground">Orders</h1><p className="mt-1 text-xs text-muted-foreground">Manage paid orders from payment confirmation through fulfillment.</p></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {stats.map((item) => { const Icon = item.icon; return <Card key={item.label} className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-2 text-xl font-semibold text-foreground">{Number(item.value).toLocaleString("id-ID")}</p><p className="mt-1 text-[11px] text-muted-foreground">{item.detail}</p></div><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Icon size={17}/></span></div></Card>; })}
    </div>
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-sm font-semibold text-foreground">Order list</h2><p className="mt-1 text-xs text-muted-foreground">Successful payments appear here automatically and can be processed by the owner.</p></div>
        <form className="flex items-center gap-2">{query && <input type="hidden" name="q" value={query}/>}<label htmlFor="order-status" className="text-xs text-muted-foreground">Status</label><select id="order-status" name="status" defaultValue={status} className="h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground"><option value="">All statuses</option>{allowedStatuses.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select><button className="h-9 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground hover:bg-muted">Apply</button></form>
      </div>
      <AdminDataTable rows={rows} columns={columns} page={page} totalPages={totalPages} totalCount={totalCount} pageSize={pageSize} basePath="/admin/orders" query={query} status={status} emptyTitle="No orders yet" emptyDescription="Orders will appear here when customers complete checkout." minWidth="1380px"/>
    </section>
  </div>;
}
