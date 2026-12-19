import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import { ArrowLeft, LockKeyhole } from "lucide-react";

import { getCartSnapshot } from "@/app/cart/actions";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import CheckoutExperience from "@/components/storefront/checkout-experience";
import { getCheckoutVouchers } from "@/app/checkout/voucher-actions";

export default async function CheckoutPage() {
  const cart = await getCartSnapshot();
  if (!cart.items.length) redirect("/");
  const [vouchers, clerkUser] = await Promise.all([getCheckoutVouchers(), currentUser()]);
  const accountProfile = clerkUser ? {
    name: clerkUser.fullName?.trim() || [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" "),
    email: clerkUser.primaryEmailAddress?.emailAddress ?? "",
  } : null;
  const defaultItemWeightGram = Math.max(1, Number(process.env.RAJAONGKIR_DEFAULT_ITEM_WEIGHT_GRAM ?? 1000) || 1000);

  return (
    <main className="min-h-screen bg-[#fafaf8] text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl="" />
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
          <CheckoutExperience cart={cart} vouchers={vouchers} defaultItemWeightGram={defaultItemWeightGram} accountProfile={accountProfile}/>
        </div>
      </div>
    </main>
  );
}
