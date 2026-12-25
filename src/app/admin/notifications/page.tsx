import { and, count, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { ArrowUpRight, Clock3, CreditCard, Mail, ShoppingBag } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { db } from "@/db/client";
import { orderEmailNotifications, orders, payments, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";
import { retryOrderEmailNotification } from "./actions";

type Activity = {
  id: string;
  kind: "order" | "payment";
  title: string;
  description: string;
  createdAt: Date;
  href: string;
  status: string;
};

type SearchParams = Promise<{ page?: string }>;

const PAGE_SIZE = 10;

async function getStoreId() {
  const demoSession = await getDemoAdminSession();
  const { userId } = demoSession ? { userId: null } : await auth();
  if (userId) return (await requireStorePermission("payments.manage")).store.id;
  if (!demoSession) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store.id;
}

const dateTime = (value: Date) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);

const relativeTime = (value: Date) => {
  const diff = Math.max(0, Date.now() - value.getTime());
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return dateTime(value);
};

const statusLabel: Record<string, string> = {
  pending: "Menunggu pembayaran",
  paid: "Sudah dibayar",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  payment_failed: "Pembayaran gagal",
  cancelled: "Dibatalkan",
  refunded: "Dikembalikan",
  failed: "Gagal",
  expired: "Kedaluwarsa",
};

const needsAttention = (status: string) =>
  ["pending", "payment_failed", "failed", "expired"].includes(status);

const emailEventLabels: Record<string, string> = {
  payment_succeeded: "Pembayaran berhasil",
  payment_failed: "Pembayaran gagal",
  order_shipped: "Pesanan dikirim",
  order_cancelled: "Pesanan dibatalkan",
  refund_processing: "Refund sedang diproses",
  refund_completed: "Refund selesai",
  refund_failed: "Refund gagal",
};
const emailStatusLabels: Record<string, string> = {
  queued: "Menunggu dikirim",
  sending: "Sedang dikirim",
  sent: "Terkirim",
  failed: "Gagal",
};

export default async function AdminNotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  const [storeId, params] = await Promise.all([getStoreId(), searchParams]);
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const fetchLimit = offset + PAGE_SIZE;

  const [orderCountRows, paymentCountRows, recentOrders, recentPayments, emailNotifications] = await Promise.all([
    db.select({ value: count() }).from(orders).where(eq(orders.storeId, storeId)),
    db.select({ value: count() }).from(payments).where(eq(payments.storeId, storeId)),
    db.select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      customerEmail: orders.customerEmail,
      createdAt: orders.createdAt,
    })
      .from(orders)
      .where(eq(orders.storeId, storeId))
      .orderBy(desc(orders.createdAt))
      .limit(fetchLimit),
    db.select({
      id: payments.id,
      orderNumber: orders.orderNumber,
      status: payments.status,
      amount: payments.amount,
      currencyCode: payments.currencyCode,
      createdAt: payments.createdAt,
    })
      .from(payments)
      .innerJoin(orders, eq(payments.orderId, orders.id))
      .where(eq(payments.storeId, storeId))
      .orderBy(desc(payments.createdAt))
      .limit(fetchLimit),
    db.select({
      id: orderEmailNotifications.id,
      orderNumber: orders.orderNumber,
      recipientEmail: orderEmailNotifications.recipientEmail,
      eventCode: orderEmailNotifications.eventCode,
      status: orderEmailNotifications.status,
      attemptCount: orderEmailNotifications.attemptCount,
      errorMessage: orderEmailNotifications.errorMessage,
      providerMessageId: orderEmailNotifications.providerMessageId,
      createdAt: orderEmailNotifications.createdAt,
      sentAt: orderEmailNotifications.sentAt,
    }).from(orderEmailNotifications)
      .innerJoin(orders, eq(orders.id, orderEmailNotifications.orderId))
      .where(eq(orderEmailNotifications.storeId, storeId))
      .orderBy(desc(orderEmailNotifications.createdAt))
      .limit(12),
  ]);

  const totalCount = (orderCountRows[0]?.value ?? 0) + (paymentCountRows[0]?.value ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const activities: Activity[] = [
    ...recentOrders.map((order) => ({
      id: `order-${order.id}`,
      kind: "order" as const,
      title: `Pesanan ${order.orderNumber}`,
      description: `${order.customerEmail} · Status: ${statusLabel[order.status] ?? order.status}`,
      createdAt: order.createdAt,
      href: "/admin/orders",
      status: order.status,
    })),
    ...recentPayments.map((payment) => ({
      id: `payment-${payment.id}`,
      kind: "payment" as const,
      title: `Pembaruan pembayaran ${payment.orderNumber}`,
      description: `${new Intl.NumberFormat("id-ID", { style: "currency", currency: payment.currencyCode, maximumFractionDigits: 0 }).format(Number(payment.amount))} · ${statusLabel[payment.status] ?? payment.status}`,
      createdAt: payment.createdAt,
      href: "/admin/payments",
      status: payment.status,
    })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(offset, offset + PAGE_SIZE);

  const columns: AdminTableColumn<Activity>[] = [
    {
      key: "activity",
      header: "Aktivitas",
      render: (item) => {
        const Icon = item.kind === "order" ? ShoppingBag : CreditCard;
        return (
          <Link href={item.href} className="group flex min-w-[220px] items-center gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.kind === "order" ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300" : "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"}`}>
              <Icon size={17} strokeWidth={1.8} />
            </span>
            <span className="font-medium text-foreground group-hover:underline">{item.title}</span>
          </Link>
        );
      },
    },
    {
      key: "detail",
      header: "Detail",
      render: (item) => (
        <div className="min-w-[180px]">
          <p className="text-xs text-muted-foreground">{item.description}</p>
          <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${needsAttention(item.status) ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>
            {statusLabel[item.status] ?? item.status}
          </span>
        </div>
      ),
    },
    {
      key: "type",
      header: "Jenis",
      render: (item) => <span className="text-xs text-muted-foreground">{item.kind === "order" ? "Pesanan" : "Pembayaran"}</span>,
    },
    {
      key: "date",
      header: "Waktu",
      render: (item) => (
        <div className="min-w-[150px]">
          <p className="flex items-center gap-1.5 text-xs text-foreground"><Clock3 size={12} />{relativeTime(item.createdAt)}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{dateTime(item.createdAt)}</p>
        </div>
      ),
    },
    {
      key: "action",
      header: "",
      render: (item) => <Link href={item.href} aria-label={`Buka ${item.title}`} className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline">Buka <ArrowUpRight size={14} /></Link>,
      headerClassName: "h-11 px-4 text-right text-xs font-medium text-muted-foreground",
      cellClassName: "px-4 py-3.5 text-right align-middle",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight text-foreground">Notifikasi</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pantau aktivitas pesanan dan pembayaran terbaru di toko Anda.
        </p>
      </div>

      <section className="space-y-3">
        <AdminDataTable
          rows={activities}
          columns={columns}
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={PAGE_SIZE}
          basePath="/admin/notifications"
          emptyTitle="Belum ada notifikasi"
          emptyDescription="Aktivitas pesanan dan pembayaran akan muncul di sini."
          minWidth="900px"
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Pengiriman email otomatis</h2>
          <p className="mt-1 text-xs text-muted-foreground">Status email pembayaran, pengiriman, pembatalan, dan refund yang dikirim melalui Brevo.</p>
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          {emailNotifications.length ? <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="bg-muted/50 text-[10px] uppercase tracking-wide text-muted-foreground">
                <tr><th className="px-4 py-3 font-semibold">Notifikasi</th><th className="px-4 py-3 font-semibold">Penerima</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-4 py-3 font-semibold">Waktu</th><th className="px-4 py-3 font-semibold">Keterangan</th><th className="px-4 py-3 font-semibold">Aksi</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {emailNotifications.map((item) => <tr key={item.id} className="align-top">
                  <td className="px-4 py-3"><p className="font-semibold text-foreground">{emailEventLabels[item.eventCode] ?? item.eventCode.replaceAll("_", " ")}</p><p className="mt-1 text-muted-foreground">Order #{item.orderNumber}</p></td>
                  <td className="px-4 py-3 text-foreground">{item.recipientEmail}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${item.status === "sent" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : item.status === "failed" ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"}`}>{emailStatusLabels[item.status] ?? item.status}</span>
                    <p className="mt-1 text-[10px] text-muted-foreground">Percobaan: {item.attemptCount}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground"><p>{dateTime(item.createdAt)}</p>{item.sentAt && <p className="mt-1">Terkirim: {dateTime(item.sentAt)}</p>}</td>
                  <td className="max-w-[260px] px-4 py-3 text-muted-foreground">{item.errorMessage ? <span className="text-destructive">{item.errorMessage}</span> : item.providerMessageId ? <span className="break-all">Brevo: {item.providerMessageId}</span> : "—"}</td>
                  <td className="px-4 py-3">{(item.status === "failed" || item.status === "queued") ? <form action={retryOrderEmailNotification}><input type="hidden" name="notificationId" value={item.id}/><button className="whitespace-nowrap rounded-md border border-input px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted">{item.status === "failed" ? "Coba kirim ulang" : "Proses kirim"}</button></form> : "—"}</td>
                </tr>)}
              </tbody>
            </table>
          </div> : <div className="px-5 py-10 text-center"><Mail size={22} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-medium text-foreground">Belum ada email notifikasi</p><p className="mt-1 text-xs text-muted-foreground">Riwayat email otomatis akan muncul setelah ada pembayaran atau perubahan status pesanan.</p></div>}
        </div>
      </section>
    </div>
  );
}
