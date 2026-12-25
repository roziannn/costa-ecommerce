"use client";

import { useState, useTransition } from "react";
import { Star, X } from "lucide-react";
import { submitOrderRating } from "./actions";
import AccountActionToast from "./account-action-toast";

export default function OrderRatingModal({ orderId, initialRating }: { orderId: string; initialRating?: number | null }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(initialRating ?? 5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitted, setSubmitted] = useState(Boolean(initialRating));
  const [pending, startTransition] = useTransition();

  function submit() {
    setError("");
    startTransition(async () => {
      try {
        await submitOrderRating(orderId, rating, comment);
        setSubmitted(true);
        setOpen(false);
        setSuccessMessage("Terima kasih! Rating pesanan berhasil dikirim.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Rating gagal dikirim. Coba lagi.");
      }
    });
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100">
        <Star size={14} className="fill-amber-400 text-amber-500" /> {submitted ? "Lihat rating" : "Beri rating"}
      </button>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="order-rating-title" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Ulasan pesanan</p><h2 id="order-rating-title" className="mt-1 text-lg font-semibold text-slate-900">{submitted ? "Rating pesanan kamu" : "Bagaimana pengalaman belanjamu?"}</h2></div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup" className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18}/></button>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">Bagikan penilaianmu untuk pesanan ini.</p>
            <div className="mt-6 flex justify-center gap-2" aria-label={`Rating ${rating} dari 5`}>
              {[1,2,3,4,5].map((value) => <button key={value} type="button" disabled={submitted} onClick={() => setRating(value)} aria-label={`${value} bintang`} className="rounded-lg p-1 transition hover:scale-110 disabled:cursor-default"><Star size={34} className={value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"} /></button>)}
            </div>
            <p className="mt-2 text-center text-xs font-medium text-slate-600">{["","Buruk","Kurang","Cukup","Puas","Sangat puas"][rating]}</p>
            {submitted ? <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-center text-xs text-emerald-700">Terima kasih! Rating sudah tersimpan.</p> : <><label htmlFor={`rating-comment-${orderId}`} className="mt-6 block text-xs font-medium text-slate-700">Catatan (opsional)</label><textarea id={`rating-comment-${orderId}`} value={comment} onChange={(event) => setComment(event.target.value)} rows={3} maxLength={1000} placeholder="Ceritakan pengalamanmu..." className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400" />{error && <p role="alert" className="mt-3 text-xs text-rose-600">{error}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">Nanti saja</button><button type="button" disabled={pending} onClick={submit} className="rounded-full bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50">{pending ? "Mengirim..." : "Kirim rating"}</button></div></>}
          </section>
        </div>
      )}
      {successMessage && <AccountActionToast message={successMessage}/>}
    </>
  );
}
