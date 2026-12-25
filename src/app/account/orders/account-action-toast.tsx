"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

type Props = {
  message: string;
  variant?: "success" | "error";
  clearNotice?: boolean;
};

export default function AccountActionToast({ message, variant = "success", clearNotice = false }: Props) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(false), 4500);
    return () => window.clearTimeout(timeout);
  }, []);

  function dismiss() {
    setVisible(false);
    if (clearNotice) {
      const url = new URL(window.location.href);
      url.searchParams.delete("notice");
      window.history.replaceState(window.history.state, "", url.pathname + (url.search ? url.search : "") + url.hash);
    }
  }

  if (!visible) return null;

  const Icon = variant === "success" ? CheckCircle2 : AlertCircle;
  const styles = variant === "success"
    ? "border-emerald-200 bg-white text-emerald-900"
    : "border-rose-200 bg-white text-rose-900";
  const iconStyles = variant === "success" ? "text-emerald-600" : "text-rose-600";

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-5 z-[120] flex justify-center sm:inset-x-auto sm:right-6 sm:justify-end">
      <div role={variant === "error" ? "alert" : "status"} aria-live="polite"
        className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-[0_12px_40px_rgba(15,23,42,0.16)] ${styles}`}>
        <Icon size={19} className={`mt-0.5 shrink-0 ${iconStyles}`} />
        <p className="min-w-0 flex-1 text-xs font-medium leading-5">{message}</p>
        <button type="button" onClick={dismiss} aria-label="Tutup notifikasi"
          className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
          <X size={16}/>
        </button>
      </div>
    </div>
  );
}
