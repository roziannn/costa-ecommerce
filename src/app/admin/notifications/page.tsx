import { and, desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { ArrowUpRight, Bell, CheckCircle2, Clock3, CreditCard, PackageCheck, ShoppingBag } from "lucide-react";

import { db } from "@/db/client";
import { orders, payments, stores } from "@/db/schema";
import { DEFAULT_STORE_SLUG } from "@/lib/auth/authorization";
import { Card } from "@/components/ui/card";

type Activity = {
  id: string;
  kind: "order" | "payment";
  title: string;
  description: string;
  createdAt: Date;
  href: string;
  status: string;
};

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
  pending: "Menunggu",
  confirmed: "Dikonfirmasi",
  processing: "Diproses",
  shipped: "Dikirim",
  delivered: "Selesai",
  cancelled: "Dibatalkan",
  refunded: "Dikembalikan",
  paid: "Berhasil dibayar",
  failed: "Gagal",
  expired: "Kedaluwarsa",
};

export default async function AdminNotificationsPage() {
  const [store] = await db
    .select({ id: stores.id })
    .from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active")))
    .limit(1);

  if (!store) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
        Default store is not configured or inactive.
      </div>
    );
  }

  const [recentOrders, recentPayments] = await Promise.all([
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
      .limit(30),
    db.select({
      id: payments.id,
      orderId: payments.orderId,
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
      .limit(30),
  ]);

  const activities: Activity[] = [
    ...recentOrders.map((order) => ({
      id: `order-${order.id}`,
      kind: "order" as const,
      title: `Pesanan baru ${order.orderNumber}`,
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
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const pendingCount = activities.filter((item) => ["pending", "failed", "requested"].includes(item.status)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Bell size={14} /> Admin / Notifications
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight text-foreground">Notifikasi</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pantau aktivitas pesanan dan pembayaran terbaru di toko Anda.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <p className="text-[11px] text-muted-foreground">Perlu diperhatikan</p>
          <p className="mt-1 text-xl font-semibold text-foreground">{pendingCount} <span className="text-xs font-normal text-muted-foreground">aktivitas</span></p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Aktivitas terbaru</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">Maksimal 60 aktivitas terbaru dari pesanan dan pembayaran.</p>
          </div>
          <span className="w-fit rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground">{activities.length} aktivitas</span>
        </div>

        {activities.length ? (
          <div className="divide-y divide-border">
            {activities.map((item) => {
              const isOrder = item.kind === "order";
              const Icon = isOrder ? ShoppingBag : CreditCard;
              const attention = ["pending", "failed", "requested"].includes(item.status);
              return (
                <Link key={item.id} href={item.href} className="group flex items-start gap-4 px-5 py-4 transition-colors hover:bg-muted/50">
                  <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isOrder ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300" : "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"}`}>
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-semibold text-foreground">{item.title}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${attention ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>
                        {statusLabel[item.status] ?? item.status}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">{item.description}</span>
                    <span className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <Clock3 size={12} /> {relativeTime(item.createdAt)} · {dateTime(item.createdAt)}
                    </span>
                  </span>
                  <ArrowUpRight size={16} className="mt-1 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="px-5 py-16 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><CheckCircle2 size={22} /></span>
            <h3 className="mt-4 text-sm font-semibold text-foreground">Belum ada notifikasi</h3>
            <p className="mt-1 text-xs text-muted-foreground">Aktivitas pesanan dan pembayaran akan muncul di sini.</p>
            <Link href="/admin" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline">
              Kembali ke dashboard <PackageCheck size={13} />
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
