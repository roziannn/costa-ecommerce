"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { cancelOrderAndRequestRefund } from "./actions";

export default function CancelOrderModal({
  orderId,
  orderNumber,
}: {
  orderId: string;
  orderNumber: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="whitespace-nowrap rounded-md border border-destructive/30 bg-background px-3 py-2 text-[11px] font-medium text-destructive transition hover:bg-destructive/5"
      >
        Cancel order
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/55 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            className="w-full max-w-lg rounded-xl border border-border bg-background p-5 text-foreground shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="cancel-order-title" className="text-base font-semibold">Batalkan pesanan</h2>
                <p className="mt-1 text-xs text-muted-foreground">Pesanan {orderNumber}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup modal" className="rounded-md px-2 py-1 text-muted-foreground hover:bg-muted">✕</button>
            </div>

            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              Pesanan hanya dapat dibatalkan sebelum diserahkan ke kurir. Stok akan langsung dikembalikan dan permintaan refund penuh dibuat. Pengembalian dana tidak otomatis; proses melalui kanal resmi DOKU sesuai metode pembayaran.
            </div>

            <form action={cancelOrderAndRequestRefund} className="mt-5 space-y-4">
              <input type="hidden" name="orderId" value={orderId}/>
              <label htmlFor={`cancel-reason-${orderId}`} className="block text-xs font-medium text-foreground">
                Alasan pembatalan <span className="text-destructive">*</span>
              </label>
              <textarea
                id={`cancel-reason-${orderId}`}
                name="reason"
                required
                minLength={3}
                maxLength={500}
                rows={3}
                placeholder="Contoh: pelanggan meminta pembatalan sebelum paket dikirim."
                className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-md border border-input px-3 text-xs font-medium text-foreground hover:bg-muted">Kembali</button>
                <button type="submit" className="inline-flex h-9 items-center gap-2 rounded-md bg-red-600 px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"><AlertTriangle size={14} strokeWidth={2.2}/>Batalkan &amp; ajukan refund</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
