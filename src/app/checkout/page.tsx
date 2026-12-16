import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LockKeyhole, MapPin, ShieldCheck, Truck } from "lucide-react";

import { getCartSnapshot } from "@/app/cart/actions";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import CheckoutForm from "@/components/storefront/checkout-form";
import CheckoutOrderSummary from "@/components/storefront/checkout-order-summary";
import { getCheckoutVouchers } from "@/app/checkout/voucher-actions";

const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default async function CheckoutPage() {
  const cart = await getCartSnapshot();
  if (!cart.items.length) redirect("/");
  const vouchers = await getCheckoutVouchers();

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
          <div className="space-y-6">
            <section className="border border-slate-200 bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white"><MapPin size={16}/></span>
                <div><h2 className="text-sm font-semibold text-slate-950">Informasi penerima</h2><p className="mt-1 text-[11px] text-slate-500">Alamat tujuan pengiriman pesanan.</p></div>
              </div>
              <CheckoutForm />
            </section>

            <section className="border border-slate-200 bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white"><Truck size={16}/></span>
                <div><h2 className="text-sm font-semibold text-slate-950">Pengiriman</h2><p className="mt-1 text-[11px] text-slate-500">Pilihan layanan pengiriman.</p></div>
              </div>
              <div className="mt-6 rounded-sm border border-slate-300 bg-[#fafaf8] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3"><span className="mt-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-slate-950"><span className="h-2 w-2 rounded-full bg-slate-950"/></span><div><p className="text-xs font-semibold text-slate-900">Pengiriman reguler</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Opsi kurir dan estimasi akan dikonfirmasi setelah alamat diisi.</p></div></div>
                  <span className="text-[10px] font-medium text-slate-500">Belum dihitung</span>
                </div>
              </div>
            </section>

            <section className="border border-slate-200 bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white"><ShieldCheck size={16}/></span>
                <div><h2 className="text-sm font-semibold text-slate-950">Metode pembayaran</h2><p className="mt-1 text-[11px] text-slate-500">Metode pembayaran akan tersedia setelah konfigurasi toko diaktifkan.</p></div>
              </div>
              <div className="mt-6 flex items-start gap-3 border border-dashed border-slate-200 bg-slate-50 p-4">
                <LockKeyhole size={16} className="mt-0.5 text-slate-400"/>
                <p className="text-[11px] leading-5 text-slate-500">Pembayaran belum dikonfigurasi. Pesanan belum dapat dikirim atau dibayar dari halaman ini.</p>
              </div>
            </section>
          </div>

          <CheckoutOrderSummary cart={cart} vouchers={vouchers}/>  </aside>
        </div>
      </div>
    </main>
  );
}
