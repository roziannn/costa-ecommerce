"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function DemoAdminLoginPage({
  error,
  loggedOut,
}: {
  error?: string;
  loggedOut?: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <section className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-card-foreground shadow-sm sm:p-10">
        <div className="mb-7 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-lg font-bold text-white">C</div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">Costa Commerce</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">Demo Admin Login</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Masuk menggunakan akun administrator demo dari database Costa.</p>
        {loggedOut && <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Kamu sudah logout.</p>}
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error === "credentials" ? "Email atau password salah, atau akun ini bukan admin aktif." : "Email dan password wajib diisi."}</p>}
        <form action="/api/admin/demo-login" method="post" className="mt-7 space-y-5">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="username" defaultValue="admin@localhost.com" required className="mt-2 h-10" />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Password</label>
            <div className="relative">
              <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-11 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100" />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-500 transition hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <Button type="submit" className="w-full">Login sebagai Admin</Button>
        </form>
        <p className="mt-6 text-center text-xs text-muted-foreground">Demo authentication · Costa internal session</p>
        <div className="mt-5 border-t border-border pt-5 text-center"><Link href="/" className="text-sm font-medium text-slate-500 hover:text-sky-700">Kembali ke storefront</Link></div>
      </section>
    </main>
  );
}
