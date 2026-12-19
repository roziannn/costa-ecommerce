import { redirect } from "next/navigation";
import AccountProfileDetails from "@/components/storefront/account-profile-details";
import AccountAddressForm from "@/components/storefront/account-address-form";
import AccountProfileCompletionNotice from "@/components/storefront/account-profile-completion-notice";
import StorefrontNavbar from "@/components/storefront/storefront-navbar";
import { getCustomerSession } from "@/lib/auth/customer-session";
export const dynamic = "force-dynamic";
export default async function AccountProfilePage() {
 const user = await getCustomerSession();
 if (!user) redirect("/sign-in");
 return <main className="min-h-screen bg-[#fafaf8] text-slate-900"><StorefrontNavbar siteName="Costa" logoUrl="" /><div className="mx-auto max-w-[1100px] px-5 pb-20 pt-10 sm:px-8 lg:px-12"><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Akun Costa</p><h1 className="mt-2 font-serif text-4xl italic tracking-tight text-slate-950 sm:text-5xl">Detail profil.</h1><p className="mt-3 text-sm text-slate-500">Informasi akun dan alamat pengiriman yang tersimpan.</p><AccountProfileCompletionNotice /><div id="profile-details"><AccountProfileDetails fullName={user.fullName ?? ""} email={user.email} /><AccountAddressForm fullName={user.fullName ?? ""} /></div></div></main>;
}