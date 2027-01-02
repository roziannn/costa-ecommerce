"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { VoucherSavingContext } from "./voucher-submit-button";

export default function VoucherCreateModal({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || saving) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, saving]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
      >
        <Plus size={15} /> Voucher
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => { if (!saving && event.target === event.currentTarget) setOpen(false); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="voucher-create-title"
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card text-card-foreground shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card/95 px-5 py-4 backdrop-blur sm:px-6">
              <div>
                <h2 id="voucher-create-title" className="text-sm font-semibold text-foreground">Tambah voucher</h2>
                <p className="mt-1 text-xs text-muted-foreground">Atur diskon, ketentuan belanja, kuota, dan periode berlaku.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} disabled={saving} aria-label="Tutup modal" className="disabled:cursor-not-allowed disabled:opacity-40 flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground">
                <X size={17}/>
              </button>
            </div>
            <div className="p-5 sm:p-6">
              <VoucherSavingContext.Provider value={setSaving}>{children}</VoucherSavingContext.Provider>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
