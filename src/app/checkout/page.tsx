import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";

import { getCartSnapshot } from "@/app/cart/actions";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import CheckoutExperience from "@/components/storefront/checkout-experience";
import { getCheckoutVouchers } from "@/app/checkout/voucher-actions";

export default async function CheckoutPage() {
  const cart = await getCartSnapshot();
  if (!cart.items.length) redirect("/");
  const vouchers = await getCheckoutVouchers();
  const defaultItemWeightGram = Math.max(1, Number(process.env.RAJAONGKIR_DEFAULT_ITEM_WEIGHT_GRAM ?? 1000) || 1000);

  return (
    <main className="min-h-screen bg-[#fafaf8] text-slate-900">
      <StorefrontNavbar />
      <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-8 sm:px-8 lg:px-12 lg:pt-12">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-slate-950"><ArrowLeft size={15}/> Kembali belanja</Link>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Costa checkout</p>
            <h1 className="mt-2 font-serif text-4xl italic tracking-tight text-slate-950 sm:text-5xl">Selesaikan pesanan.</h1>
            <p className="mt-3 text-sm text-slate-500">Lengkapi detail pengiriman dan pembayaran untuk pesananmu.</p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500"><LockKeyhole size={14}/> Informasi checkout aman</div>
        </div>
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start">
          <CheckoutExperience cart={cart} vouchers={vouchers} defaultItemWeightGram={defaultItemWeightGram}/>
          <section className="border border-slate-200 bg-white p-5 sm:p-7">
            <h2 className="text-sm font-semibold text-slate-950">Metode pembayaran</h2>
            <p className="mt-1 text-[11px] text-slate-500">Metode pembayaran akan tersedia setelah konfigurasi toko diaktifkan.</p>
            <div className="mt-6 flex items-start gap-3 border border-dashed border-slate-200 bg-slate-50 p-4">
              <LockKeyhole size={16} className="mt-0.5 text-slate-400"/>
              <p className="text-[11px] leading-5 text-slate-500">Pembayaran belum dikonfigurasi. Pesanan belum dapat dikirim atau dibayar dari halaman ini.</p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
