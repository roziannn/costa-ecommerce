"use client";

import { useState } from "react";

export default function CheckoutForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", city: "", province: "", postalCode: "", notes: "" });
  const fields = [
    { key: "name", label: "Nama penerima", placeholder: "Nama lengkap", required: true },
    { key: "email", label: "Email", placeholder: "nama@email.com", required: true, type: "email" },
    { key: "phone", label: "Nomor WhatsApp", placeholder: "08xxxxxxxxxx", required: true },
    { key: "address", label: "Alamat lengkap", placeholder: "Nama jalan, nomor rumah, gedung, RT/RW", required: true, wide: true },
    { key: "province", label: "Provinsi", placeholder: "Contoh: Jawa Barat", required: true },
    { key: "city", label: "Kota / Kabupaten", placeholder: "Contoh: Bekasi", required: true },
    { key: "postalCode", label: "Kode pos", placeholder: "Kode pos", required: true },
  ] as const;

  return (
    <form className="mt-6" onSubmit={(event) => event.preventDefault()}>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => <label key={field.key} className={`block ${"wide" in field && field.wide ? "sm:col-span-2" : ""}`}>
          <span className="mb-2 block text-[11px] font-medium text-slate-700">{field.label}{field.required && <span className="ml-1 text-rose-500">*</span>}</span>
          {field.key === "address" ? <textarea required rows={3} value={form[field.key]} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} placeholder={field.placeholder} className="w-full resize-y border border-slate-200 bg-white px-3 py-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-500"/> : <input required type={"type" in field ? field.type : "text"} value={form[field.key]} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} placeholder={field.placeholder} className="h-11 w-full border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-500"/>}
        </label>)}
        <label className="block sm:col-span-2">
          <span className="mb-2 block text-[11px] font-medium text-slate-700">Catatan pesanan <span className="font-normal text-slate-400">(opsional)</span></span>
          <textarea rows={2} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Catatan untuk penjual atau kurir" className="w-full resize-y border border-slate-200 bg-white px-3 py-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-500"/>
        </label>
      </div>
      <p className="mt-5 text-[10px] leading-5 text-slate-400">Formulir ini menyiapkan detail penerima. Penyimpanan alamat dan pembuatan pesanan akan diaktifkan bersama integrasi checkout.</p>
    </form>
  );
}
