import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getCustomerSession } from "@/lib/auth/customer-session";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PrintInvoiceButton from "../print-invoice-button";
import ConfirmOrderReceivedButton from "../confirm-order-received-button";
import AccountActionToast from "../account-action-toast";
import { db } from "@/db/client";
import { orderAddresses, orderItems, orders, payments, paymentMethods, refunds, shipments, stores } from "@/db/schema";


export const dynamic = "force-dynamic";

const money = (amount: string | number, currency: string) => new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);
const date = (value: Date) => new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(value);
const dateTime = (value: Date) => new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" }).format(value);
const statusText: Record<string, string> = { pending: "Menunggu pembayaran", paid: "Lunas", refund_pending: "Refund sedang diproses", refund_failed: "Refund gagal diproses", refunded: "Dana dikembalikan", processing: "Sedang diproses", shipped: "Dalam pengiriman", completed: "Selesai", payment_failed: "Pembayaran gagal", failed: "Gagal", cancelled: "Dibatalkan", expired: "Kedaluwarsa" };

export default async function OrderDetailPage({ params, searchParams }: { params: Promise<{ orderId: string }>; searchParams: Promise<{ notice?: string }> }) {
  const user = await getCustomerSession();
  if (!user) redirect("/sign-in");
  const email = user.email;
  if (!email) notFound();
  const [{ orderId }, queryParams] = await Promise.all([params, searchParams]);
  const [store] = await db.select({ id: stores.id, name: stores.name, defaultCurrency: stores.defaultCurrency }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) notFound();
  const [order] = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.storeId, store.id), eq(orders.customerEmail, email))).limit(1);
  if (!order) notFound();

  const [items, addresses, paymentRows, shipmentRows, refundRows] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db.select().from(orderAddresses).where(eq(orderAddresses.orderId, order.id)),
    db.select({ status: payments.status, amount: payments.amount, paidAt: payments.paidAt, methodName: paymentMethods.name }).from(payments).leftJoin(paymentMethods, eq(payments.paymentMethodId, paymentMethods.id)).where(eq(payments.orderId, order.id)).limit(1),
    db.select().from(shipments).where(eq(shipments.orderId, order.id)).limit(1),
    db.select({
      status: refunds.status,
      amount: refunds.amount,
      reason: refunds.reason,
      providerRefundId: refunds.providerRefundId,
    }).from(refunds).innerJoin(payments, eq(payments.id, refunds.paymentId))
      .where(eq(payments.orderId, order.id)).orderBy(desc(refunds.createdAt)).limit(1),
  ]);
  const shipping = addresses.find((item) => item.addressType === "shipping");
  const billing = addresses.find((item) => item.addressType === "billing");
  const payment = paymentRows[0];
  const shipment = shipmentRows[0];
  const refund = refundRows[0];
  const currency = order.currencyCode || store.defaultCurrency;
  const paymentStatus = payment?.status ?? "pending";

  return <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900 print:bg-white print:p-0">
    <div className="mx-auto mb-5 flex max-w-[820px] items-center justify-between gap-3 print:hidden">
      <Link href="/account/orders" className="inline-flex items-center gap-2 text-xs text-slate-600 hover:text-slate-950"><ArrowLeft size={15}/> Kembali ke transaksi</Link>
      {order.status === "shipped" && <ConfirmOrderReceivedButton orderId={order.id} returnTo={"/account/orders/" + order.id} />}<PrintInvoiceButton/>
    </div>
    {queryParams.notice === "received" && <AccountActionToast message="Pesanan berhasil dikonfirmasi diterima. Terima kasih sudah berbelanja di Costa." clearNotice />}
    <article className="relative mx-auto max-w-[820px] overflow-hidden bg-white px-7 py-9 shadow-sm sm:px-12 sm:py-12 print:max-w-none print:px-0 print:py-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-7">
        <div><p className="text-2xl font-black tracking-tight">costa</p><p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-slate-500">goods & living</p><p className="mt-4 text-xs font-semibold text-slate-700">{store.name}</p></div>
        <div className="text-right"><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Detail transaksi</p><h1 className="mt-1 text-xl font-semibold">#{order.orderNumber}</h1><p className="mt-2 text-xs text-slate-500">Tanggal: {date(order.createdAt)}</p><div className="mt-3 flex flex-wrap justify-end gap-2"><span className={"inline-flex rounded-full px-3 py-1 text-[10px] font-semibold " + (["paid", "refunded"].includes(paymentStatus) ? "bg-emerald-50 text-emerald-700" : paymentStatus === "refund_failed" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700")}>Pembayaran: {statusText[paymentStatus] ?? paymentStatus}</span><span className={"inline-flex rounded-full px-3 py-1 text-[10px] font-semibold " + (order.status === "cancelled" ? "bg-rose-50 text-rose-700" : order.status === "completed" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700")}>Pesanan: {statusText[order.status] ?? order.status}</span></div></div>
      </header>
      {paymentStatus === "paid" && <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center print:absolute print:inset-0" aria-label="PAID"><span className="select-none rotate-[-18deg] border-[6px] border-emerald-600/45 px-8 py-3 text-6xl font-black tracking-[0.2em] text-emerald-600/45 sm:text-7xl print:border-emerald-600/40 print:text-emerald-600/40">PAID</span></div>}
      <section className="grid gap-7 py-7 sm:grid-cols-2">
        <div><h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Ditagihkan kepada</h2><p className="mt-3 text-sm font-semibold">{billing?.recipientName ?? shipping?.recipientName ?? "Pelanggan"}</p><p className="mt-1 text-xs text-slate-600">{email}</p>{billing && <><p className="mt-2 text-xs leading-5 text-slate-600">{billing.addressLine}, {billing.city}, {billing.province} {billing.postalCode ?? ""}</p><p className="text-xs text-slate-600">{billing.phone}</p></>}</div>
        <div><h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Alamat pengiriman</h2>{shipping ? <><p className="mt-3 text-sm font-semibold">{shipping.recipientName}</p><p className="mt-1 text-xs leading-5 text-slate-600">{shipping.addressLine}, {shipping.city}, {shipping.province} {shipping.postalCode ?? ""}</p><p className="text-xs text-slate-600">{shipping.phone}</p></> : <p className="mt-3 text-xs text-slate-500">Tidak ada alamat pengiriman.</p>}</div>
      </section>
      <section>
        <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Rincian pesanan</h2>
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-3 font-semibold sm:px-4">Produk</th><th className="px-2 py-3 text-right font-semibold">Qty</th><th className="px-2 py-3 text-right font-semibold">Harga</th><th className="px-3 py-3 text-right font-semibold sm:px-4">Jumlah</th></tr></thead>
            <tbody>{items.map((item) => <tr key={item.id} className="border-t border-slate-100"><td className="px-3 py-3 sm:px-4"><p className="font-medium text-slate-800">{item.productNameSnapshot}</p>{item.variantSnapshot && <p className="mt-1 text-[10px] text-slate-500">{item.variantSnapshot}</p>}<p className="mt-1 text-[10px] text-slate-400">SKU: {item.skuSnapshot}</p></td><td className="px-2 py-3 text-right tabular-nums">{Number(item.quantity).toLocaleString("id-ID")}</td><td className="px-2 py-3 text-right tabular-nums">{money(item.unitPrice, currency)}</td><td className="px-3 py-3 text-right font-medium tabular-nums sm:px-4">{money(item.lineTotal, currency)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="ml-auto mt-6 max-w-[320px] space-y-2.5 text-xs">
        <div className="flex justify-between gap-4 text-slate-600"><span>Subtotal</span><span className="tabular-nums">{money(order.subtotal, currency)}</span></div>
        {Number(order.discountTotal) > 0 && <div className="flex justify-between gap-4 text-emerald-700"><span>Diskon</span><span className="tabular-nums">− {money(order.discountTotal, currency)}</span></div>}
        <div className="flex justify-between gap-4 text-slate-600"><span>Pengiriman</span><span className="tabular-nums">{money(order.shippingTotal, currency)}</span></div>
        {Number(order.taxTotal) > 0 && <div className="flex justify-between gap-4 text-slate-600"><span>Pajak</span><span className="tabular-nums">{money(order.taxTotal, currency)}</span></div>}
        <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-sm font-bold"><span>Total pembayaran</span><span className="tabular-nums">{money(order.grandTotal, currency)}</span></div>
      </section>
      <section className="mt-8 grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-2">
        <div><h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Informasi pembayaran</h2><p className="mt-2 text-xs text-slate-700">Metode: {payment?.methodName ?? "Belum dipilih"}</p><p className="mt-1 text-xs text-slate-700">Status: {statusText[paymentStatus] ?? paymentStatus}</p>{payment?.paidAt && <p className="mt-1 text-xs text-slate-500">Dibayar: {dateTime(payment.paidAt)}</p>}</div>
        <div><h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Informasi pengiriman</h2>{shipment ? <><p className="mt-2 text-xs text-slate-700">{shipment.courierNameSnapshot}{shipment.serviceNameSnapshot ? " · " + shipment.serviceNameSnapshot : ""}</p><p className="mt-1 text-xs text-slate-700">Resi: {shipment.trackingNumber ?? "Belum tersedia"}</p></> : <p className="mt-2 text-xs text-slate-500">Informasi pengiriman belum tersedia.</p>}</div>
      </section>
      {refund && <section className={"mt-8 rounded-xl border p-4 " + (refund.status === "refunded" ? "border-emerald-200 bg-emerald-50/70 text-emerald-950" : refund.status === "failed" ? "border-rose-200 bg-rose-50/70 text-rose-950" : "border-amber-200 bg-amber-50/70 text-amber-950")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Informasi refund</h2>
          <span className="rounded-full bg-white px-3 py-1 text-[10px] font-semibold capitalize">{({ requested: "Permintaan diterima", processing: "Sedang diproses", refunded: "Dana dikembalikan", failed: "Proses refund gagal" } as Record<string, string>)[refund.status] ?? refund.status}</span>
        </div>
        <p className="mt-3 text-sm font-semibold tabular-nums">{money(refund.amount, currency)}</p>
        {refund.reason && <p className="mt-2 text-xs leading-5 text-slate-600">{refund.reason}</p>}
        {refund.providerRefundId && <p className="mt-2 text-[10px] text-slate-500">Referensi refund: {refund.providerRefundId}</p>}
        <p className="mt-3 text-[10px] leading-5 text-slate-500">Waktu dana diterima kembali mengikuti proses bank atau penyedia pembayaran.</p>
      </section>}
      <footer className="mt-10 border-t border-slate-200 pt-5 text-center"><p className="text-xs font-semibold text-slate-700">Terima kasih telah berbelanja di Costa.</p><p className="mt-1 text-[10px] text-slate-400">Invoice ini diterbitkan secara elektronik dan sah tanpa tanda tangan.</p></footer>
    </article>
    <style>{'@media print { @page { size: A4; margin: 14mm; } body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }'}</style>
  </main>;
}
