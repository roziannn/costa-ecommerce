"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, RefreshCw } from "lucide-react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const isForbidden = error.digest === "AUTH-403" || error.message === "You do not have permission to perform this action.";
  const isUnauthenticated = error.digest === "AUTH-401";

  useEffect(() => {
    console.error("[admin-page-error]", error);
  }, [error]);

  const errorCode = isForbidden ? "AUTH-403" : isUnauthenticated ? "AUTH-401" : error.digest || "ADMIN-500";
  const message = isForbidden
    ? "You do not have permission to perform this action."
    : isUnauthenticated
      ? "Your session is no longer valid. Please sign in again."
      : "Something went wrong while loading this page.";

  return (
    <section className="flex min-h-[calc(100vh-72px)] items-center justify-center px-5 py-12">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert size={27} strokeWidth={1.7} />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {isForbidden ? "Access denied" : isUnauthenticated ? "Authentication required" : "Page error"}
        </p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight text-foreground">
          {message}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          {isForbidden
            ? "Akun Anda belum memiliki permission untuk membuka halaman ini. Hubungi administrator store jika akses ini diperlukan."
            : isUnauthenticated
              ? "Silakan login kembali untuk melanjutkan."
              : "Coba muat ulang halaman. Jika masalah berlanjut, hubungi administrator."}
        </p>
        <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
          <span className="text-[11px] text-muted-foreground">Error code</span>
          <code className="text-xs font-semibold text-foreground">{errorCode}</code>
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            <RefreshCw size={15} /> Coba lagi
          </button>
          {isUnauthenticated ? (
            <button
              type="button"
              onClick={() => router.push("/admin-login")}
              className="h-10 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent"
            >
              Login
            </button>
          ) : (
            <button
              type="button"
              onClick={() => router.push("/admin")}
              className="h-10 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent"
            >
              Kembali ke Overview
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
