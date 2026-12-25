import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getCustomerSession } from "@/lib/auth/customer-session";
import { redirect } from "next/navigation";
import { ArrowLeft, Eye, Package, ReceiptText } from "lucide-react";
import { db } from "@/db/client";
import { orderItems, orderRatings, orders, payments, stores } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import ConfirmOrderReceivedButton from "./confirm-order-received-button";
import AccountActionToast from "./account-action-toast";
import OrderRatingModal from "./order-rating-modal";

export const dynamic = "force-dynamic";

type Transaction = { id: string; orderNumber: string; status: string; grandTotal: string; currencyCode: string; createdAt: Date; paymentStatus: string | null; itemName: string | null; quantity: string | null };
type GroupedOrder = Omit<Transaction, "itemName" | "quantity"> & { items: { name: string; quantity: string }[] };

const money = (amount: string, currency: string) => new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);
const labels: Record<string, string> = { pending: "Menunggu pembayaran", paid: "Pembayaran berhasil", success: "Pembayaran berhasil", refund_pending: "Refund sedang diproses", refund_failed: "Refund gagal diproses", refunded: "Dana dikembalikan", processing: "Sedang diproses", shipped: "Dalam pengiriman", completed: "Selesai", payment_failed: "Pembayaran gagal", failed: "Pembayaran gagal", cancelled: "Dibatalkan", expired: "Kedaluwarsa" };
const statusStyle = (status: string) => ["paid", "success", "completed", "refunded"].includes(status) ? "bg-emerald-50 text-emerald-700" : ["processing", "shipped"].includes(status) ? "bg-sky-50 text-sky-700" : ["failed", "payment_failed", "refund_failed", "cancelled", "expired"].includes(status) ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700";
const orderLabels: Record<string, string> = { paid: "Menunggu pengiriman", success: "Menunggu pengiriman" };
const orderStatusStyle = (status: string) => ["paid", "success", "processing", "shipped"].includes(status) ? "bg-sky-50 text-sky-700" : statusStyle(status);

export default async function CustomerOrdersPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const params = await searchParams;
  const user = await getCustomerSession();
  if (!user) redirect("/sign-in");
  const email = user.email;
  if (!email) return <main className="min-h-screen bg-[#fafaf8]"><StorefrontNavbar siteName="Costa" logoUrl="" /><div className="mx-auto max-w-4xl px-5 py-16 text-sm text-slate-500">Email akun tidak ditemukan.</div></main>;

  const [store] = await db.select({ id: stores.id }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const rows: Transaction[] = store ? await db.select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status, grandTotal: orders.grandTotal, currencyCode: orders.currencyCode, createdAt: orders.createdAt, paymentStatus: payments.status, itemName: orderItems.productNameSnapshot, quantity: orderItems.quantity }).from(orders).leftJoin(payments, eq(payments.orderId, orders.id)).leftJoin(orderItems, eq(orderItems.orderId, orders.id)).where(and(eq(orders.storeId, store.id), eq(orders.customerEmail, email))).orderBy(desc(orders.createdAt)) : [];
  const groupedMap = new Map<string, GroupedOrder>();
  for (const row of rows) {
    const existing = groupedMap.get(row.id) ?? { id: row.id, orderNumber: row.orderNumber, status: row.status, grandTotal: row.grandTotal, currencyCode: row.currencyCode, createdAt: row.createdAt, paymentStatus: row.paymentStatus, items: [] };
    if (row.itemName) existing.items.push({ name: row.itemName, quantity: row.quantity ?? "1" });
    groupedMap.set(row.id, existing);
  }
  const transactions = Array.from(groupedMap.values());
  const savedRatings = store ? await db.select({ orderId: orderRatings.orderId, rating: orderRatings.rating }).from(orderRatings).where(and(eq(orderRatings.storeId, store.id), eq(orderRatings.customerEmail, email))) : [];
  const ratingByOrder = new Map(savedRatings.map((item) => [item.orderId, Number(item.rating)]));

  return <main className="min-h-screen bg-[#fafaf8] text-slate-900">
    <StorefrontNavbar siteName="Costa" logoUrl="" />
    <div className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
      
      <Link href="/" className="inline-flex items-center gap-2 text-xs text-slate-500 transition hover:text-slate-900"><ArrowLeft size={14}/> Kembali ke toko</Link>
      {(params.notice === "received" || params.notice === "rating") && <AccountActionToast message={params.notice === "received" ? "Pesanan berhasil dikonfirmasi diterima. Terima kasih sudah berbelanja di Costa." : "Terima kasih! Rating pesanan berhasil dikirim."} clearNotice />}
      <div className="mt-7 flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100"><ReceiptText size={20}/></span><div><h1 className="text-2xl font-semibold tracking-tight">Transaksi Saya</h1><p className="mt-1 text-xs text-slate-500">Riwayat pesanan dan status pembayaran akunmu.</p></div></div>
      {transactions.length ? <div className="mt-8 space-y-4">{transactions.map((order) => { const paymentStatus = order.paymentStatus ?? "pending"; return <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_3px_16px_rgba(15,23,42,0.03)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4"><div><p className="text-[10px] uppercase tracking-[0.12em] text-slate-400">Nomor pesanan</p><p className="mt-1 text-sm font-semibold">{order.orderNumber}</p><p className="mt-1 text-[11px] text-slate-400">{new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" }).format(order.createdAt)}</p></div><div className="flex flex-wrap gap-2"><span className={"rounded-full px-3 py-1.5 text-[10px] font-semibold " + statusStyle(paymentStatus)}>Bayar: {labels[paymentStatus] ?? paymentStatus}</span><span className={"rounded-full px-3 py-1.5 text-[10px] font-semibold " + orderStatusStyle(order.status)}>Pesanan: {orderLabels[order.status] ?? labels[order.status] ?? order.status}</span></div></div>
        <div className="space-y-2 py-4">{order.items.map((item, index) => <div key={index} className="flex items-center gap-2 text-xs text-slate-600"><Package size={14} className="shrink-0 text-slate-400"/><span>{item.name}</span><span className="text-slate-400">× {Number(item.quantity).toLocaleString("id-ID")}</span></div>)}</div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><div><span className="block text-xs text-slate-500">Total pembayaran</span><span className="mt-1 block text-sm font-semibold">{money(order.grandTotal, order.currencyCode)}</span></div><div className="flex flex-wrap items-center gap-2"><Link href={"/account/orders/" + order.id} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"><Eye size={14}/> Lihat detail</Link>{order.status === "shipped" && <ConfirmOrderReceivedButton orderId={order.id} returnTo="/account/orders" />}{order.status === "completed" && <OrderRatingModal orderId={order.id} initialRating={ratingByOrder.get(order.id) ?? null}/>}</div></div>
      </article>; })}</div> : <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><Package size={30} className="mx-auto text-slate-300"/><h2 className="mt-4 text-sm font-semibold">Belum ada transaksi</h2><p className="mt-2 text-xs text-slate-500">Pesanan yang dibuat menggunakan email akun ini akan muncul di sini.</p><Link href="/" className="mt-5 inline-flex rounded-full bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-700">Mulai belanja</Link></div>}
    </div>
  </main>;
}