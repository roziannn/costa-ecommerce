import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import Image from "next/image";
import dokuLogo from "@/img/doku.png";
import { auth } from "@clerk/nextjs/server";
import { ArrowDownLeft, ArrowUpRight, Banknote, CreditCard, ExternalLink, FlaskConical, ShieldAlert, ShieldCheck, Wallet } from "lucide-react";

import { db } from "@/db/client";
import { paymentMethods, payments, paymentProviders, stores, orders } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";

type PaymentRow = {
  id: string;
  orderNumber: string;
  customerEmail: string;
  methodName: string;
  providerName: string;
  status: string;
  amount: string;
  currencyCode: string;
  paidAt: Date | null;
  createdAt: Date;
};

const money = (amount: string | number, currency = "IDR") =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);

const dateTime = (value: Date | null) => value
  ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(value)
  : "—";

function statusVariant(status: string): "success" | "warning" | "destructive" | "secondary" {
  switch (status.toLowerCase()) {
    case "paid": case "succeeded": case "success": case "completed":
      return "success";
    case "pending": case "processing": case "requires_action": case "refund_pending":
      return "warning";
    case "failed": case "expired": case "cancelled": case "refund_failed":
      return "destructive";
    case "refunded": case "partially_refunded":
      return "success";
    default:
      return "secondary";
  }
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

const columns: AdminTableColumn<PaymentRow>[] = [
  {
    key: "order", header: "Order",
    render: (row) => <div><p className="font-semibold text-foreground">{row.orderNumber}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.customerEmail}</p></div>,
  },
  {
    key: "method", header: "Payment method",
    render: (row) => <div><p className="text-sm text-foreground">{row.methodName}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.providerName}</p></div>,
  },
  {
    key: "amount", header: "Amount",
    render: (row) => <span className="font-medium tabular-nums text-foreground">{money(row.amount, row.currencyCode)}</span>,
  },
  {
    key: "status", header: "Status",
    render: (row) => <Badge variant={statusVariant(row.status)} className="capitalize">{row.status.replaceAll("_", " ")}</Badge>,
  },
  {
    key: "paidAt", header: "Paid at",
    render: (row) => <span className="text-xs text-muted-foreground">{dateTime(row.paidAt)}</span>,
  },
  {
    key: "createdAt", header: "Created",
    render: (row) => <span className="text-xs text-muted-foreground">{dateTime(row.createdAt)}</span>,
  },
];

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string; q?: string }> }) {
  const [storeId, params] = await Promise.all([getStoreId(), searchParams]);
  const pageSize = 10;
  const page = Math.max(1, Number(params.page) || 1);
  const query = params.q?.trim() ?? "";
  const allowedStatuses = ["pending", "paid", "refund_pending", "refund_failed", "failed", "refunded", "expired", "cancelled"];
  const status = allowedStatuses.includes(params.status ?? "") ? params.status! : "";
  const filters = [eq(payments.storeId, storeId)];
  if (status) filters.push(eq(payments.status, status));
  if (query) filters.push(or(ilike(orders.orderNumber, `%${query}%`), ilike(orders.customerEmail, `%${query}%`), ilike(payments.status, `%${query}%`), ilike(paymentMethods.name, `%${query}%`))!);
  const filter = and(...filters);

  const [summaryRows, paymentRows, methodRows, countRows] = await Promise.all([
    db.select({
      total: sql<string>`count(*)`,
      paid: sql<string>`count(*) filter (where ${payments.status} in ('paid', 'refund_pending', 'refund_failed'))`,
      pending: sql<string>`count(*) filter (where ${payments.status} = 'pending')`,
      revenue: sql<string>`coalesce(sum(${payments.amount}) filter (where ${payments.status} in ('paid', 'refund_pending', 'refund_failed')), 0)`,
    }).from(payments).where(eq(payments.storeId, storeId)),
    db.select({
      id: payments.id, orderNumber: orders.orderNumber, customerEmail: orders.customerEmail,
      methodName: paymentMethods.name, providerName: paymentProviders.displayName,
      status: payments.status, amount: payments.amount, currencyCode: payments.currencyCode,
      paidAt: payments.paidAt, createdAt: payments.createdAt,
    }).from(payments)
      .innerJoin(orders, eq(payments.orderId, orders.id))
      .leftJoin(paymentMethods, eq(payments.paymentMethodId, paymentMethods.id))
      .leftJoin(paymentProviders, eq(paymentMethods.providerId, paymentProviders.id))
      .where(filter).orderBy(desc(payments.createdAt)).limit(pageSize).offset((page - 1) * pageSize),
    db.select({
      id: paymentMethods.id, name: paymentMethods.name, code: paymentMethods.code,
      methodType: paymentMethods.methodType, isActive: paymentMethods.isActive,
      providerName: paymentProviders.displayName,
    }).from(paymentMethods)
      .leftJoin(paymentProviders, eq(paymentMethods.providerId, paymentProviders.id))
      .where(eq(paymentMethods.storeId, storeId)).orderBy(paymentMethods.sortOrder),
    db.select({ count: sql<string>`count(*)` }).from(payments).where(filter),
  ]);

  const summary = summaryRows[0];
  const totalCount = Number(countRows[0]?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const rows: PaymentRow[] = paymentRows.map((row) => ({
    ...row,
    methodName: row.methodName ?? "Method unavailable",
    providerName: row.providerName ?? "Manual / direct",
  }));
  const statCards = [
    { label: "Total payments", value: Number(summary?.total ?? 0).toLocaleString("id-ID"), detail: "All payment records", icon: CreditCard },
    { label: "Paid payments", value: Number(summary?.paid ?? 0).toLocaleString("id-ID"), detail: "Paid, including pending or failed refunds", icon: ArrowDownLeft },
    { label: "Pending payments", value: Number(summary?.pending ?? 0).toLocaleString("id-ID"), detail: "Awaiting payment", icon: Wallet },
    { label: "Paid amount", value: money(summary?.revenue ?? 0), detail: "Excludes completed refunds", icon: Banknote },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Payments</h1>
        <p className="mt-1 text-xs text-muted-foreground">Monitor payment transactions, payment status, and available payment methods.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          return <Card key={item.label} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-2 text-xl font-semibold tracking-tight text-foreground">{item.value}</p><p className="mt-1 text-[11px] text-muted-foreground">{item.detail}</p></div>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Icon size={17}/></span>
            </div>
          </Card>;
        })}
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-sm font-semibold text-foreground">Payment transactions</h2><p className="mt-1 text-xs text-muted-foreground">Review incoming payments and their latest recorded status.</p></div>
          <form className="flex items-center gap-2">
            {query && <input type="hidden" name="q" value={query}/>}
            <label htmlFor="payment-status" className="text-xs text-muted-foreground">Status</label>
            <select id="payment-status" name="status" defaultValue={status} className="h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground" >
              <option value="">All statuses</option>
              {allowedStatuses.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
            </select>
            <button className="h-9 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground hover:bg-muted">Apply</button>
          </form>
        </div>
        <AdminDataTable
          rows={rows}
          columns={columns}
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={pageSize}
          basePath="/admin/payments"
          query={query}
          status={status}
          emptyTitle="No payment transactions yet"
          emptyDescription="Payment records will appear here after customers place orders and start checkout."
          minWidth="980px"
        />
      </section>

      <section className="space-y-3">
        <div><h2 className="text-sm font-semibold text-foreground">Payment methods</h2><p className="mt-1 text-xs text-muted-foreground">Payment methods configured for this store.</p></div>
        <Card className="divide-y divide-border">
          {methodRows.length ? methodRows.map((method) => (
            <div key={method.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground"><ArrowUpRight size={16}/></span>
                <div><p className="text-sm font-medium text-foreground">{method.name}</p><p className="mt-0.5 text-[11px] text-muted-foreground">{method.providerName ?? method.methodType} · {method.code}</p></div>
              </div>
              <Badge variant={method.isActive ? "success" : "secondary"}>{method.isActive ? "Active" : "Inactive"}</Badge>
            </div>
          )) : <div className="px-5 py-10 text-center"><p className="text-sm font-medium text-foreground">No payment methods configured</p><p className="mt-1 text-xs text-muted-foreground">Add a payment method to make it available during checkout.</p></div>}
        </Card>

        <Card className="overflow-hidden border-border bg-card shadow-sm">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex min-w-0 items-start gap-0">
              <div className="flex h-11 w-[88px] shrink-0 items-center justify-center">
                <Image src={dokuLogo} alt="DOKU" width={176} height={88} className="h-auto max-h-11 w-auto max-w-[88px] object-contain" priority/>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">DOKU Payment Gateway</h3>
                  <Badge variant="outline" className="inline-flex items-center gap-1.5">
                    <FlaskConical size={12}/>
                    {(process.env.DOKU_ENV ?? "sandbox").toLowerCase() === "production" ? "Production" : "Sandbox"}
                  </Badge>
                  <Badge variant={process.env.DOKU_CLIENT_ID && process.env.DOKU_SECRET_KEY ? "success" : "warning"} className="inline-flex items-center gap-1.5">
                    {process.env.DOKU_CLIENT_ID && process.env.DOKU_SECRET_KEY ? <ShieldCheck size={12}/> : <ShieldAlert size={12}/>}
                    {process.env.DOKU_CLIENT_ID && process.env.DOKU_SECRET_KEY ? "Kredensial terdeteksi" : "Kredensial belum lengkap"}
                  </Badge>
                </div>
                <p className="mt-1.5 max-w-2xl text-xs leading-5 text-muted-foreground">
                  Kelola akun merchant DOKU, aktifkan metode pembayaran, dan ambil Client ID serta Secret Key untuk konfigurasi integrasi Costa.
                </p>
              </div>
            </div>
            <a
              href={(process.env.DOKU_ENV ?? "sandbox").toLowerCase() === "production" ? "https://dashboard.doku.com/bo/login" : "https://sandbox.doku.com/bo/login"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-xs font-semibold text-background shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Login DOKU
              <ExternalLink size={14}/>
            </a>
          </div>
        </Card>
      </section>
    </div>
  );
}
