"use client";

import { useState } from "react";
import { updateOrderStatus } from "./actions";

type Props = {
  orderId: string;
  courierName: string | null;
  serviceName: string | null;
};

export default function ShippingConfirmModal({ orderId, courierName, serviceName }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="whitespace-nowrap rounded-md bg-foreground px-3 py-2 text-[11px] font-medium text-background hover:opacity-90"
      >
        Mark shipped
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="shipping-confirm-title"
            className="w-full max-w-lg rounded-xl border border-border bg-background p-5 text-foreground shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="shipping-confirm-title" className="text-base font-semibold">Konfirmasi pengiriman</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Pastikan paket dan alamat penerima sudah diperiksa sebelum pesanan ditandai dikirim.
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup modal" className="rounded-md px-2 py-1 text-muted-foreground hover:bg-muted">✕</button>
            </div>

            <form action={updateOrderStatus} className="mt-5 space-y-5">
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="status" value="shipped" />

              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Kurir pengiriman</p>
                {courierName ? (
                  <>
                    <p className="mt-1 text-sm font-semibold">{courierName}</p>
                    {serviceName && <p className="mt-0.5 text-xs text-muted-foreground">{serviceName}</p>}
                    <input type="hidden" name="courierName" value={courierName} />
                    <input type="hidden" name="serviceName" value={serviceName ?? ""} />
                  </>
                ) : (
                  <div className="mt-2">
                    <p className="mb-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                      Pilihan kurir tidak tercatat pada pesanan lama ini. Masukkan nama kurir secara manual untuk melanjutkan.
                    </p>
                    <label htmlFor={`courier-${orderId}`} className="mb-1 block text-xs font-medium">Nama kurir <span className="text-destructive">*</span></label>
                    <input
                      id={`courier-${orderId}`}
                      name="courierName"
                      required
                      maxLength={120}
                      placeholder="Contoh: JNE, J&T, SiCepat"
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                    />
                    <input type="hidden" name="serviceName" value="" />
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold">Checklist sebelum dikirim</p>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
                  <input type="checkbox" name="packageChecked" value="yes" required className="mt-0.5 h-4 w-4 accent-current" />
                  <span><span className="block text-xs font-medium">Kelengkapan paket sudah diperiksa</span><span className="mt-1 block text-[11px] leading-4 text-muted-foreground">Produk, jumlah, dan kondisi paket sudah sesuai pesanan.</span></span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
                  <input type="checkbox" name="addressChecked" value="yes" required className="mt-0.5 h-4 w-4 accent-current" />
                  <span><span className="block text-xs font-medium">Alamat penerima sudah diperiksa</span><span className="mt-1 block text-[11px] leading-4 text-muted-foreground">Nama penerima, nomor telepon, dan alamat tujuan sudah sesuai.</span></span>
                </label>
              </div>

              <div>
                <label htmlFor={`tracking-${orderId}`} className="mb-1.5 block text-xs font-semibold">Nomor resi <span className="text-destructive">*</span></label>
                <input
                  id={`tracking-${orderId}`}
                  name="trackingNumber"
                  required
                  maxLength={120}
                  autoComplete="off"
                  placeholder="Masukkan nomor resi pengiriman"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-md border border-input px-4 text-xs font-medium hover:bg-muted">Batal</button>
                <button type="submit" className="h-9 rounded-md bg-foreground px-4 text-xs font-semibold text-background hover:opacity-90">Konfirmasi & tandai dikirim</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
