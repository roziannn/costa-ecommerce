"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type Props = { message: string; variant?: "success" | "error" | "info" | "warning" };

export default function AdminFlashMessage({ message, variant = "success" }: Props) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
      const url = new URL(window.location.href);
      ["created", "updated", "deleted", "saved", "error", "drafted"].forEach((key) => url.searchParams.delete(key));
      window.history.replaceState({}, "", url.pathname + (url.search ? url.search : "") + url.hash);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    error: "border-rose-200 bg-rose-50 text-rose-700",
    info: "border-blue-200 bg-blue-50 text-blue-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
  };
  const Icon = variant === "success" ? CheckCircle2 : variant === "error" || variant === "warning" ? AlertCircle : Info;

  return (
    <div role={variant === "error" ? "alert" : "status"} aria-live="polite"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${styles[variant]}`}>
      <Icon size={18} className="mt-0.5 shrink-0"/>
      <p className="min-w-0 flex-1 font-medium">{message}</p>
      <button type="button" aria-label="Tutup notifikasi"
        onClick={() => {
          setVisible(false);
          const url = new URL(window.location.href);
          ["created", "updated", "deleted", "saved", "error"].forEach((key) => url.searchParams.delete(key));
          window.history.replaceState({}, "", url.pathname + (url.search ? url.search : "") + url.hash);
          window.dispatchEvent(new PopStateEvent("popstate"));
        }}
        className="rounded-md p-0.5 opacity-70 transition hover:bg-black/5 hover:opacity-100"><X size={15}/></button>
    </div>
  );
}
