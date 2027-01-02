"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type TurnstileApi = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    action: string;
    theme?: "light" | "dark" | "auto";
    size?: "normal" | "flexible" | "compact";
    callback: (token: string) => void;
    "expired-callback"?: () => void;
    "error-callback"?: () => void;
  }) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

type Mode = "login" | "register" | "forgot" | "reset";

export default function CustomerAuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const captchaContainer = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const token = params.get("token") ?? "";
  const protectedMode = mode === "login" || mode === "register" || mode === "forgot";
  // Isian dikunci sampai verifikasi captcha selesai.
  const locked = protectedMode && !captchaToken;
  const captchaAction = mode === "forgot" ? "forgot_password" : mode;
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  const titles: Record<Mode, string> = {
    login: "Selamat datang kembali.",
    register: "Buat akun Costa.",
    forgot: "Lupa password?",
    reset: "Atur password baru.",
  };
  const descriptions: Record<Mode, string> = {
    login: "Masuk untuk melihat pesanan dan menyimpan produk favoritmu.",
    register: "Daftar untuk menikmati pengalaman belanja yang lebih personal.",
    forgot: "Masukkan email akunmu. Jika terdaftar, kami akan mengirim tautan reset.",
    reset: "Gunakan password baru minimal 8 karakter.",
  };
  const endpoint: Record<Mode, string> = {
    login: "/api/auth/customer/login",
    register: "/api/auth/customer/register",
    forgot: "/api/auth/customer/forgot-password",
    reset: "/api/auth/customer/reset-password",
  };

  useEffect(() => {
    if (!protectedMode || !siteKey || !turnstileReady || !captchaContainer.current || !window.turnstile) return;

    const container = captchaContainer.current;
    container.replaceChildren();
    setCaptchaToken("");
    const id = window.turnstile.render(container, {
      sitekey: siteKey,
      action: captchaAction,
      theme: "light",
      size: "flexible",
      callback: (newToken) => setCaptchaToken(newToken),
      "expired-callback": () => setCaptchaToken(""),
      "error-callback": () => setCaptchaToken(""),
    });
    widgetId.current = id;

    return () => {
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [protectedMode, siteKey, turnstileReady, captchaAction, pathname]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    if ((mode === "register" || mode === "reset") && password.length < 8) {
      setError("Password minimal 8 karakter.");
      setLoading(false);
      return;
    }
    if (mode === "register" && password !== confirmPassword) {
      setError("Konfirmasi password tidak sama.");
      setLoading(false);
      return;
    }
    try {
      if (protectedMode && !captchaToken) {
        throw new Error("Selesaikan verifikasi keamanan terlebih dahulu.");
      }
      const payload = mode === "register" ? { fullName: name, email, password, captchaToken }
        : mode === "login" ? { email, password, captchaToken }
        : mode === "forgot" ? { email, captchaToken }
        : { token, password };
      const response = await fetch(endpoint[mode], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message || "Permintaan gagal diproses.");
      if (mode === "login") {
        router.replace("/");
        router.refresh();
        return;
      }
      setMessage(result.message || "Berhasil.");
      if (mode === "reset") window.setTimeout(() => router.replace("/sign-in"), 1200);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
      if (protectedMode && widgetId.current && window.turnstile) {
        window.turnstile.reset(widgetId.current);
        setCaptchaToken("");
      }
    }
  }

  const verified = params.get("verified");
  return (
    <main className="[color-scheme:light] flex min-h-screen items-center justify-center bg-[#fafaf8] px-5 py-12 text-slate-900">
      {protectedMode && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={() => setTurnstileReady(true)} />}
      {mode === "login" && params.get("reason") === "login_required" && (
        <div role="alert" className="fixed inset-x-0 top-0 z-50 border-b border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-700">Anda harus login untuk berbelanja.</div>
      )}
      <div className="w-full max-w-[440px]">
        <Link href="/" className="inline-flex flex-col leading-none">
          <span className="text-4xl font-black tracking-[-0.06em] text-black">costa</span>
          <span className="mt-1.5 text-[9px] tracking-[0.18em] text-slate-500">GOODS & LIVING</span>
        </Link>
        <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_12px_50px_rgba(15,23,42,0.05)] sm:p-9">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Costa account</p>
          <h1 className="mt-3 font-serif text-3xl italic tracking-tight">{titles[mode]}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{descriptions[mode]}</p>
          {mode === "login" && verified === "1" && <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-xs text-emerald-700">Email berhasil diverifikasi. Silakan masuk.</p>}
          {mode === "login" && verified === "0" && <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-xs text-rose-700">Tautan verifikasi tidak valid atau sudah kedaluwarsa.</p>}
          {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}
          {message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-700">{message}</p>}
          <form onSubmit={submit} className="mt-7 space-y-4">
            {mode === "register" && <label className="block text-xs font-semibold text-slate-700">Nama lengkap<input required minLength={2} maxLength={160} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-slate-500 disabled:cursor-not-allowed autofill:shadow-[inset_0_0_0_1000px_#fff] autofill:[-webkit-text-fill-color:#0f172a]" disabled={locked} placeholder="Nama kamu"/></label>}
            {(mode === "login" || mode === "register" || mode === "forgot") && <label className="block text-xs font-semibold text-slate-700">Email<input required type="email" maxLength={255} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-slate-500 disabled:cursor-not-allowed autofill:shadow-[inset_0_0_0_1000px_#fff] autofill:[-webkit-text-fill-color:#0f172a]" disabled={locked} placeholder="nama@email.com"/></label>}
            {(mode === "login" || mode === "register" || mode === "reset") && <div className="block text-xs font-semibold text-slate-700">
              <label htmlFor="customer-password">{mode === "reset" ? "Password baru" : "Password"}</label>
              <div className="relative mt-2">
                <input id="customer-password" required type={showPassword ? "text" : "password"} minLength={mode === "login" ? 1 : 8} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 pr-12 text-sm outline-none transition focus:border-slate-500 disabled:cursor-not-allowed autofill:shadow-[inset_0_0_0_1000px_#fff] autofill:[-webkit-text-fill-color:#0f172a]" disabled={locked} placeholder={mode === "login" ? "Masukkan password" : "Minimal 8 karakter"}/>
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Sembunyikan password" : "Lihat password"} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 transition hover:text-slate-800">{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
              </div>
            </div>}
            {mode === "register" && <div className="block text-xs font-semibold text-slate-700">
              <label htmlFor="customer-confirm-password">Konfirmasi password</label>
              <div className="relative mt-2">
                <input id="customer-confirm-password" required type={showConfirmPassword ? "text" : "password"} minLength={8} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 pr-12 text-sm outline-none transition focus:border-slate-500 disabled:cursor-not-allowed autofill:shadow-[inset_0_0_0_1000px_#fff] autofill:[-webkit-text-fill-color:#0f172a]" disabled={locked} placeholder="Ulangi password"/>
                <button type="button" onClick={() => setShowConfirmPassword((value) => !value)} aria-label={showConfirmPassword ? "Sembunyikan konfirmasi password" : "Lihat konfirmasi password"} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 transition hover:text-slate-800">{showConfirmPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
              </div>
              {confirmPassword && password !== confirmPassword && <p className="mt-2 text-[11px] font-normal text-rose-600">Konfirmasi password belum sama.</p>}
            </div>}
            {protectedMode && siteKey && <div className="flex justify-center"><div ref={captchaContainer} /></div>}
            {protectedMode && !siteKey && <p className="text-xs text-rose-600">Verifikasi keamanan belum dikonfigurasi. Silakan hubungi administrator.</p>}
            {protectedMode && siteKey && !captchaToken && <p className="text-center text-[11px] text-slate-400">Selesaikan verifikasi keamanan sebelum melanjutkan.</p>}
            {mode === "reset" && !token && <p className="text-xs text-rose-600">Token reset tidak ditemukan. Silakan minta tautan reset yang baru.</p>}
            <button type="submit" disabled={loading || (mode === "reset" && !token) || (protectedMode && (!siteKey || !captchaToken))} className="flex h-12 w-full items-center justify-center rounded-full bg-slate-950 px-5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Memproses..." : mode === "login" ? "Masuk" : mode === "register" ? "Buat akun" : mode === "forgot" ? "Kirim tautan reset" : "Simpan password baru"}</button>
          </form>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            {mode === "login" && <><Link href="/forgot-password" className="font-semibold text-slate-800 hover:underline">Lupa password?</Link><span>Belum punya akun? <Link href="/sign-up" className="font-semibold text-slate-900 hover:underline">Daftar</Link></span></>}
            {mode === "register" && <span>Sudah punya akun? <Link href="/sign-in" className="font-semibold text-slate-900 hover:underline">Masuk</Link></span>}
            {(mode === "forgot" || mode === "reset") && <Link href="/sign-in" className="font-semibold text-slate-900 hover:underline">Kembali ke login</Link>}
          </div>
        </section>
        <p className="mt-6 text-center text-[11px] text-slate-400">Dengan melanjutkan, kamu menyetujui ketentuan penggunaan Costa.</p>
      </div>
    </main>
  );
}
