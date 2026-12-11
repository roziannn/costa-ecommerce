import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { LogIn, LogOut, UserPlus } from "lucide-react";

export default async function HomePage() {
  const { userId } = await auth();

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-8 text-slate-900 sm:px-10">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <Link href="/" className="text-sm font-bold tracking-wide text-sky-800">COSTA ECOMMERCE</Link>
        <div className="flex items-center gap-2">
          <Link href="/admin-login" className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-700 hover:bg-sky-100">Admin Demo</Link>
          {userId ? (
            <>
              <Link href="/admin" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Admin</Link>
              <SignOutButton redirectUrl="/sign-in">
                <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100">
                  <LogOut size={16} fill="currentColor" /> Logout
                </button>
              </SignOutButton>
            </>
          ) : (
            <>
              <Link href="/sign-in" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <LogIn size={16} fill="currentColor" /> Login
              </Link>
              <Link href="/sign-up" className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700">
                <UserPlus size={16} fill="currentColor" /> Daftar
              </Link>
            </>
          )}
        </div>
      </header>
      <section className="mx-auto mt-10 flex min-h-[70vh] max-w-5xl flex-col justify-center rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-14">
        <div className="mb-8 inline-flex w-fit items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold tracking-wide text-sky-800 ring-1 ring-sky-100">
          <span className="h-2 w-2 rounded-full bg-sky-500" /> SPRINT 0 · FOUNDATION
        </div>
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.24em] text-sky-700">Costa Ecommerce</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-6xl">A clean foundation for your next commerce experience.</h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-slate-600">The application shell is ready. Architecture, database domains, migrations, and seed configuration are being established before storefront and admin features are introduced.</p>
        <div className="mt-10 grid gap-3 sm:grid-cols-3">
          {[[ "Frontend", "Next.js App Router" ], [ "Database", "Neon + PostgreSQL" ], [ "Data layer", "Drizzle ORM" ]].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
