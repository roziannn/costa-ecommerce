"use client";

import { createContext, useContext, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Dipakai pembungkus form (modal / panel edit) untuk tahu kapan penyimpanan berjalan. */
export const VoucherSavingContext = createContext<(saving: boolean) => void>(() => {});

/** Harus diletakkan di dalam <form> agar status pengirimannya terbaca. */
export default function VoucherSubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const setSaving = useContext(VoucherSavingContext);

  useEffect(() => {
    if (!pending) return;
    setSaving(true);
    return () => setSaving(false);
  }, [pending, setSaving]);

  return (
    <Button type="submit" disabled={pending} aria-busy={pending}>
      {pending && <Loader2 size={14} className="animate-spin" />}
      {pending ? "Menyimpan..." : label}
    </Button>
  );
}
