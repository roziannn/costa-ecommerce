"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

export default function AdminToast({ message, variant = "success" }: { message: string; variant?: "success" | "error" }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(false), 3000);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  const styles = variant === "success"
    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
    : "border-rose-300 bg-rose-50 text-rose-900";

  return (
    <div role="status" aria-live="polite" className={`flex items-center justify-between gap-3 rounded-xl border px-5 py-3.5 text-sm font-semibold shadow-sm ${styles}`}>
      <span>{message}</span>
      <button type="button" onClick={() => setVisible(false)} aria-label="Close notification" className="shrink-0 rounded-md p-1 opacity-75 transition hover:bg-black/5 hover:opacity-100">
        <X size={17} strokeWidth={2.5}/>
      </button>
    </div>
  );
}
