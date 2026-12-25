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
    if (clearNotice) {
      const url = new URL(window.location.href);
      url.searchParams.delete("notice");
      window.history.replaceState(window.history.state, "", url.pathname + (url.search ? url.search : "") + url.hash);
    }
    const timeout = window.setTimeout(() => setVisible(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [clearNotice]);

  function dismiss() {
    setVisible(false);
  }

  if (!visible) return null;

  const Icon = variant === "success" ? CheckCircle2 : AlertCircle;
  const styles = variant === "success"
    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
    : "border-rose-200 bg-rose-50 text-rose-900";
  const iconStyles = variant === "success" ? "text-emerald-600" : "text-rose-600";

  return (
    <div role={variant === "error" ? "alert" : "status"} aria-live="polite"
      className={`mb-5 flex items-start gap-3 border px-4 py-3.5 ${styles}`}>
      <Icon size={18} className={`mt-0.5 shrink-0 ${iconStyles}`} />
      <p className="min-w-0 flex-1 text-xs font-medium leading-5">{message}</p>
      <button type="button" onClick={dismiss} aria-label="Tutup notifikasi"
        className="shrink-0 rounded-md p-0.5 opacity-70 transition hover:bg-black/5 hover:opacity-100">
        <X size={15}/>
      </button>
    </div>
  );
}
