import { count, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { ArrowUpRight, Clock3, CreditCard, ShoppingBag } from "lucide-react";

import { db } from "@/db/client";
import { orders, payments } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import AdminDataTable, { type AdminTableColumn } from "@/components/admin/admin-data-table";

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

export default async function AdminNotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ store }, params] = await Promise.all([
    requireStorePermission("payments.manage"),
    searchParams,
  ]);
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const fetchLimit = offset + PAGE_SIZE;

  const [orderCountRows, paymentCountRows, recentOrders, recentPayments] = await Promise.all([
    db.select({ value: count() }).from(orders).where(eq(orders.storeId, store.id)),
    db.select({ value: count() }).from(payments).where(eq(payments.storeId, store.id)),
    db.select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      customerEmail: orders.customerEmail,
      createdAt: orders.createdAt,
    })
      .from(orders)
      .where(eq(orders.storeId, store.id))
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
      .where(eq(payments.storeId, store.id))
      .orderBy(desc(payments.createdAt))
      .limit(fetchLimit),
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
        <div>
          <h2 className="text-sm font-semibold text-foreground">Aktivitas terbaru</h2>
          <p className="mt-1 text-xs text-muted-foreground">Riwayat aktivitas pesanan dan pembayaran.</p>
        </div>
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
    </div>
  );
}
