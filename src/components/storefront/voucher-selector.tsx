"use client";

import { useMemo, useState } from "react";
import { Check, ChevronRight, Tag, X } from "lucide-react";
import type { CheckoutVoucher } from "@/app/checkout/voucher-actions";

const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
function getDiscount(voucher: CheckoutVoucher, subtotal: number) {
  const type = voucher.discountType.toLowerCase();
  const amount = type.includes("percent") || type.includes("percentage") || type.includes("persen") ? subtotal * voucher.value / 100 : voucher.value;
  return Math.max(0, Math.min(Math.round(amount), subtotal));
}
function getDescription(voucher: CheckoutVoucher) {
  const type = voucher.discountType.toLowerCase();
  const discount = type.includes("percent") || type.includes("percentage") || type.includes("persen") ? "Diskon " + voucher.value + "% untuk pesananmu" : "Potongan " + money(voucher.value) + " untuk pesananmu";
  const conditions = [voucher.minOrderAmount ? "Min. belanja " + money(voucher.minOrderAmount) : "", voucher.maxOrderAmount ? "Maks. belanja " + money(voucher.maxOrderAmount) : ""].filter(Boolean).join(" · ");
  return conditions ? discount + " · " + conditions : discount;
}

export default function VoucherSelector({ vouchers, subtotal, onSelect }: { vouchers: CheckoutVoucher[]; subtotal: number; onSelect: (voucher: CheckoutVoucher | null) => void }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<CheckoutVoucher | null>(null);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const discount = useMemo(() => selected ? getDiscount(selected, subtotal) : 0, [selected, subtotal]);
  const chooseVoucher = (voucher: CheckoutVoucher) => {
    setSelected(voucher); onSelect(voucher); setInput(voucher.code); setMessage("Voucher berhasil dipilih."); setOpen(false);
  };
  const applyCode = () => {
    const match = vouchers.find((v) => v.code.toLowerCase() === input.trim().toLowerCase() && (!v.minOrderAmount || subtotal >= v.minOrderAmount) && (!v.maxOrderAmount || subtotal <= v.maxOrderAmount));
    if (!match) { setSelected(null); onSelect(null); setMessage("Kode tidak tersedia atau subtotal belum memenuhi ketentuan voucher."); return; }
    chooseVoucher(match);
  };
  const removeVoucher = () => { setSelected(null); onSelect(null); setInput(""); setMessage(""); };

  return (
    <div className="mt-5 border-y border-slate-100 py-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900"><Tag size={14}/> Voucher promo</div>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 transition hover:text-slate-950">Lihat voucher <ChevronRight size={13}/></button>
      </div>
      <div className="flex gap-2">
        <input value={input} onChange={(event) => { setInput(event.target.value.toUpperCase()); setMessage(""); }} placeholder="Masukkan kode voucher" aria-label="Kode voucher" className="h-10 min-w-0 flex-1 border border-slate-200 bg-white px-3 text-[11px] uppercase outline-none placeholder:normal-case placeholder:text-slate-400 focus:border-slate-500"/>
        <button type="button" onClick={applyCode} className="h-10 border border-slate-900 bg-slate-900 px-4 text-[11px] font-semibold text-white transition hover:bg-slate-700">Pakai</button>
      </div>
      {message && <p role="status" className={"mt-2 text-[10px] " + (selected ? "text-emerald-700" : "text-rose-600")}>{message}</p>}
      {selected && <div className="mt-3 flex items-center justify-between gap-3 border border-emerald-200 bg-emerald-50/70 p-3">
        <div className="flex min-w-0 items-center gap-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-emerald-700"><Check size={14}/></span><div className="min-w-0"><p className="text-[11px] font-semibold text-slate-900">{selected.code}</p><p className="text-[10px] text-slate-500">{getDescription(selected)}</p></div></div>
        <button type="button" onClick={removeVoucher} aria-label="Hapus voucher" className="shrink-0 p-1 text-slate-400 hover:text-slate-900"><X size={14}/></button>
      </div>}
      {open && <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/45 p-0 sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="voucher-modal-title" className="flex max-h-[85dvh] w-full max-w-[520px] flex-col bg-white shadow-2xl">
          <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div><h3 id="voucher-modal-title" className="text-sm font-semibold text-slate-950">Voucher tersedia</h3><p className="mt-1 text-[10px] text-slate-500">{vouchers.length} voucher dapat digunakan</p></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup voucher" className="p-2 text-slate-500 hover:text-slate-950"><X size={18}/></button>
          </header>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
            {vouchers.length ? vouchers.map((voucher) => <article key={voucher.id} className={"flex items-center justify-between gap-3 border p-4 " + (selected?.id === voucher.id ? "border-slate-900 bg-slate-50" : "border-slate-200")}>
              <div className="flex min-w-0 items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center bg-slate-100 text-slate-800"><Tag size={16}/></span><div className="min-w-0"><p className="text-xs font-bold tracking-wide text-slate-950">{voucher.code}</p><p className="mt-1 text-[11px] text-slate-600">{getDescription(voucher)}</p>{voucher.endsAt && <p className="mt-1 text-[10px] text-slate-400">Berlaku sampai {new Date(voucher.endsAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>}</div></div>
              <button type="button" disabled={(voucher.minOrderAmount !== null && subtotal < voucher.minOrderAmount) || (voucher.maxOrderAmount !== null && subtotal > voucher.maxOrderAmount)} onClick={() => chooseVoucher(voucher)} className="shrink-0 border border-slate-900 px-3 py-2 text-[10px] font-semibold text-slate-900 transition hover:bg-slate-900 hover:text-white">{selected?.id === voucher.id ? "Terpilih" : (voucher.minOrderAmount !== null && subtotal < voucher.minOrderAmount) || (voucher.maxOrderAmount !== null && subtotal > voucher.maxOrderAmount) ? "Belum memenuhi" : "Pakai"}</button>
            </article>) : <div className="py-12 text-center"><Tag size={24} className="mx-auto text-slate-300"/><p className="mt-3 text-xs font-semibold text-slate-700">Belum ada voucher tersedia</p><p className="mt-1 text-[10px] text-slate-400">Voucher aktif dari Costa akan muncul di sini.</p></div>}
          </div>
          <footer className="border-t border-slate-200 p-4"><button type="button" onClick={() => setOpen(false)} className="h-11 w-full bg-slate-950 text-xs font-semibold text-white transition hover:bg-slate-800">Selesai</button></footer>
        </section>
      </div>}
      <div className="sr-only" aria-live="polite">Potongan voucher {money(discount)}</div>
    </div>
  );
}
