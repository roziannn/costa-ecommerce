import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, Clock3, XCircle } from "lucide-react";

import { db } from "@/db/client";
import { orders, payments, stores } from "@/db/schema";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";

export const dynamic = "force-dynamic";

export default async function PaymentCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const params = await searchParams;
  const invoice = params.order?.trim();
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const [record] = invoice && store ? await db.select({
    orderNumber: orders.orderNumber,
    orderStatus: orders.status,
    paymentStatus: payments.status,
    grandTotal: orders.grandTotal,
  }).from(orders).innerJoin(payments, eq(payments.orderId, orders.id))
    .where(and(eq(orders.storeId, store.id), eq(orders.orderNumber, invoice))).limit(1) : [];

  const paid = record?.paymentStatus === "paid" || record?.paymentStatus === "success";
  const failed = record?.paymentStatus === "failed";
  const Icon = paid ? CheckCircle2 : failed ? XCircle : Clock3;
  const heading = paid ? "Pembayaran berhasil" : failed ? "Pembayaran belum berhasil" : "Menunggu konfirmasi pembayaran";
  const description = paid
    ? "Pembayaran pesananmu sudah dikonfirmasi. Terima kasih sudah berbelanja di Costa."
    : failed
      ? "Pembayaran belum berhasil diproses. Jika ingin mencoba kembali, silakan hubungi tim Costa."
      : "Kamu sudah kembali dari halaman DOKU. Status pembayaran akan diperbarui otomatis setelah notifikasi resmi DOKU diterima. Jangan melakukan pembayaran ulang sebelum status diperbarui.";

  return (
    <main className="min-h-screen bg-[#fafaf8] text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl="" />
      <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-20 text-center">
        <Icon size={48} className={paid ? "text-emerald-600" : failed ? "text-rose-600" : "text-amber-600"} />
        <h1 className="mt-6 font-serif text-3xl italic tracking-tight">{heading}</h1>
        <p className="mt-3 text-sm leading-7 text-slate-500">{description}</p>
        {record && <div className="mt-8 w-full border border-slate-200 bg-white p-5 text-left">
          <div className="flex justify-between gap-4 text-xs"><span className="text-slate-500">Nomor pesanan</span><span className="font-semibold">{record.orderNumber}</span></div>
          <div className="mt-3 flex justify-between gap-4 text-xs"><span className="text-slate-500">Total</span><span className="font-semibold">Rp {Number(record.grandTotal).toLocaleString("id-ID")}</span></div>
          <div className="mt-3 flex justify-between gap-4 text-xs"><span className="text-slate-500">Status</span><span className="font-semibold capitalize">{record.paymentStatus}</span></div>
        </div>}
        <p className="mt-6 text-[10px] leading-5 text-slate-400">Halaman ini bukan bukti pembayaran. Status final bersumber dari notifikasi server DOKU.</p>
        <Link href="/" className="mt-8 inline-flex h-11 items-center bg-slate-950 px-6 text-xs font-semibold text-white transition hover:bg-slate-700">Kembali ke toko</Link>
      </div>
    </main>
  );
}
