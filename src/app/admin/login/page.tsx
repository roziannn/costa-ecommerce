"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function DemoAdminLoginPage() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const loggedOut = searchParams.get("loggedOut") === "1";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="mb-7 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-lg font-bold text-white">C</div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">Costa Commerce</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Demo Admin Login</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Masuk menggunakan akun administrator demo dari database Costa.</p>

        {loggedOut && <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Kamu sudah logout.</p>}
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error === "credentials" ? "Email atau password salah, atau akun ini bukan admin aktif." : "Email dan password wajib diisi."}</p>}

        <form action="/api/admin/demo-login" method="post" className="mt-7 space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" defaultValue="admin@localhost.com" required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100" />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100" />
          </div>
          <button type="submit" className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-700">Login sebagai Admin</button>
        </form>
        <p className="mt-6 text-center text-xs text-slate-400">Demo authentication · Costa internal session</p>
        <div className="mt-5 border-t border-slate-100 pt-5 text-center">
          <Link href="/" className="text-sm font-medium text-slate-500 hover:text-sky-700">Kembali ke storefront</Link>
        </div>
      </section>
    </main>
  );
}
