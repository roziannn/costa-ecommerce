"use client";

import { useState } from "react";
import { LoaderCircle, Save, UserRound, Mail, LockKeyhole } from "lucide-react";

export default function AccountProfileDetails({ fullName: initialName, email }: { fullName: string; email: string }) {
  const [fullName, setFullName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError(false);
    try {
      const response = await fetch("/api/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Nama lengkap gagal diperbarui.");
      setFullName(data.fullName ?? fullName.trim());
      setMessage(data.message || "Nama lengkap berhasil diperbarui.");
    } catch (err) {
      setError(true);
      setMessage(err instanceof Error ? err.message : "Nama lengkap gagal diperbarui.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-8 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_3px_16px_rgba(15,23,42,0.03)] sm:p-7">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700"><UserRound size={17}/></span>
        <div><h2 className="text-sm font-semibold text-slate-900">Informasi pribadi</h2><p className="mt-1 text-xs text-slate-500">Perbarui nama yang digunakan pada akun Costa.</p></div>
      </div>
      <form onSubmit={saveProfile} className="mt-6 space-y-5">
        <div>
          <label htmlFor="profile-full-name" className="mb-2 block text-xs font-medium text-slate-700">Nama lengkap</label>
          <input id="profile-full-name" name="fullName" type="text" autoComplete="name" minLength={2} maxLength={160} required
            value={fullName} onChange={(event) => setFullName(event.target.value)} disabled={saving}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-100 disabled:opacity-60"/>
        </div>
        <div>
          <label htmlFor="profile-email" className="mb-2 block text-xs font-medium text-slate-600">Alamat email</label>
          <div className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500">
            <Mail size={15} className="shrink-0 text-slate-400"/>
            <input id="profile-email" type="email" value={email} readOnly aria-readonly="true"
              className="min-w-0 flex-1 cursor-not-allowed border-0 bg-transparent p-0 text-sm text-slate-500 outline-none"/>
            <LockKeyhole size={14} className="shrink-0 text-slate-400"/>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Email tidak dapat diubah karena digunakan sebagai identitas login akun.</p>
        </div>
        {message && <p role="status" className={`text-xs ${error ? "text-rose-600" : "text-emerald-700"}`}>{message}</p>}
        <button type="submit" disabled={saving || fullName.trim().length < 2 || fullName.trim() === initialName.trim()}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? <LoaderCircle size={14} className="animate-spin"/> : <Save size={14}/>}
          {saving ? "Menyimpan..." : "Simpan perubahan"}
        </button>
      </form>
    </section>
  );
}
