"use client";

import { useState } from "react";
import { updateRefundStatus } from "./actions";

const statusLabel: Record<string, string> = {
  requested: "Diminta",
  processing: "Sedang diproses",
  refunded: "Selesai",
  failed: "Gagal",
};

export default function RefundManagementModal({
  refundId,
  status,
  amount,
  currencyCode,
  providerRefundId,
  reason,
}: {
  refundId: string;
  status: string;
  amount: string;
  currencyCode: string;
  providerRefundId: string | null;
  reason: string | null;
}) {
  const [open, setOpen] = useState(false);
  const money = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="whitespace-nowrap rounded-md border border-border bg-background px-3 py-2 text-[11px] font-medium text-foreground transition hover:bg-muted"
      >
        Kelola refund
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
            aria-labelledby="refund-management-title"
            className="w-full max-w-lg rounded-xl border border-border bg-background p-5 text-foreground shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="refund-management-title" className="text-base font-semibold">Kelola refund</h2>
                <p className="mt-1 text-xs text-muted-foreground">Pengembalian dana penuh untuk pesanan yang dibatalkan.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup modal" className="rounded-md px-2 py-1 text-muted-foreground hover:bg-muted">✕</button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-3">
              <div><p className="text-[10px] text-muted-foreground">Nominal refund</p><p className="mt-1 text-sm font-semibold tabular-nums">{money}</p></div>
              <div><p className="text-[10px] text-muted-foreground">Status</p><p className="mt-1 text-sm font-semibold">{statusLabel[status] ?? status}</p></div>
            </div>

            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              Proses pengembalian dana melalui DOKU Back Office atau prosedur dukungan DOKU sesuai metode pembayaran dan ketentuan merchant. Setelah DOKU mengonfirmasi refund, masukkan referensi di bawah dan tandai selesai. Perubahan di Costa tidak mengirim dana ke pelanggan.
            </div>

            {status === "requested" && (
              <form action={updateRefundStatus} className="mt-5 flex justify-end gap-2">
                <input type="hidden" name="refundId" value={refundId}/>
                <input type="hidden" name="status" value="processing"/>
                <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-md border border-input px-3 text-xs font-medium hover:bg-muted">Tutup</button>
                <button type="submit" className="h-9 rounded-md bg-foreground px-3.5 text-xs font-semibold text-background hover:opacity-90">Mulai proses refund</button>
              </form>
            )}

            {status === "failed" && (
              <form action={updateRefundStatus} className="mt-5 flex justify-end gap-2">
                <input type="hidden" name="refundId" value={refundId}/>
                <input type="hidden" name="status" value="processing"/>
                <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-md border border-input px-3 text-xs font-medium hover:bg-muted">Tutup</button>
                <button type="submit" className="h-9 rounded-md bg-foreground px-3.5 text-xs font-semibold text-background hover:opacity-90">Coba proses lagi</button>
              </form>
            )}

            {status === "processing" && (
              <div className="mt-5 space-y-3">
                <form action={updateRefundStatus} className="space-y-2">
                  <input type="hidden" name="refundId" value={refundId}/>
                  <input type="hidden" name="status" value="refunded"/>
                  <label htmlFor={`refund-reference-${refundId}`} className="block text-xs font-medium">Referensi refund DOKU <span className="text-destructive">*</span></label>
                  <input
                    id={`refund-reference-${refundId}`}
                    name="providerRefundId"
                    required
                    minLength={3}
                    maxLength={180}
                    defaultValue={providerRefundId ?? ""}
                    placeholder="Masukkan ID atau referensi refund"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-md border border-input px-3 text-xs font-medium hover:bg-muted">Tutup</button>
                    <button type="submit" className="h-9 rounded-md bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700">Tandai refund selesai</button>
                  </div>
                </form>
                <form action={updateRefundStatus} className="flex justify-end border-t border-border pt-3">
                  <input type="hidden" name="refundId" value={refundId}/>
                  <input type="hidden" name="status" value="failed"/>
                  <input type="hidden" name="note" value="Refund ditandai gagal oleh admin."/>
                  <button type="submit" className="text-xs font-medium text-destructive hover:underline">Tandai gagal</button>
                </form>
              </div>
            )}

            {status === "refunded" && (
              <div className="mt-5 space-y-3">
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <p className="font-semibold">Alasan refund</p>
                  <p className="mt-1">{reason || "Alasan refund tidak dicatat."}</p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs leading-5 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                  Refund sudah ditandai selesai. Referensi: <strong className="font-bold">{providerRefundId || "Tidak dicatat"}</strong>.
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
