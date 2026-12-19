import { UserProfile } from "@clerk/nextjs";
import AccountPhoneForm from "@/components/storefront/account-phone-form";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import StorefrontNavbar from "@/components/storefront/storefront-navbar";

export default async function AccountProfilePage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  return (
    <main className="min-h-screen bg-[#fafaf8] text-slate-900">
      <StorefrontNavbar siteName="Costa" logoUrl="" />
      <div className="mx-auto max-w-[1100px] px-5 pb-20 pt-10 sm:px-8 lg:px-12">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Akun Costa</p>
        <h1 className="mt-2 font-serif text-4xl italic tracking-tight text-slate-950 sm:text-5xl">Detail profil.</h1>
        <p className="mt-3 text-sm text-slate-500">Kelola nama dan alamat email yang digunakan untuk akun serta checkout.</p>
        <div className="mt-8">
          <UserProfile routing="hash" />
          <AccountPhoneForm />
        </div>
      </div>
    </main>
  );
}
