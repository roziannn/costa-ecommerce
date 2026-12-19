import { redirect } from "next/navigation";
import AccountPhoneForm from "@/components/storefront/account-phone-form";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import { getCustomerSession } from "@/lib/auth/customer-session";

export const dynamic = "force-dynamic";

export default async function AccountProfilePage() {
  const user = await getCustomerSession();
  if (!user) redirect("/sign-in");

  return (
    <main className="min-h-screen bg-[#fafaf8] text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl="" />
      <div className="mx-auto max-w-[1100px] px-5 pb-20 pt-10 sm:px-8 lg:px-12">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Akun Costa</p>
        <h1 className="mt-2 font-serif text-4xl italic tracking-tight text-slate-950 sm:text-5xl">Detail profil.</h1>
        <p className="mt-3 text-sm text-slate-500">Informasi akun yang digunakan untuk pesanan dan checkout.</p>
        <section className="mt-8 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_3px_16px_rgba(15,23,42,0.03)] sm:p-7">
          <p className="text-xs text-slate-400">Nama lengkap</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{user.fullName || "Belum diatur"}</p>
          <p className="mt-5 text-xs text-slate-400">Alamat email</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{user.email}</p>
          <p className="mt-3 text-[11px] text-slate-400">Email akun sudah diverifikasi.</p>
        </section>
        <AccountPhoneForm />
      </div>
    </main>
  );
}
