"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Phone, Save } from "lucide-react";

export default function AccountPhoneForm() {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/account/profile", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Nomor HP gagal dimuat.");
        if (active) setPhone(data.phone || "");
      })
      .catch((err: unknown) => {
        if (active) { setError(true); setMessage(err instanceof Error ? err.message : "Nomor HP gagal dimuat."); }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function savePhone(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setMessage(""); setError(false);
    try {
      const response = await fetch("/api/account/profile", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Nomor HP gagal disimpan.");
      setPhone(data.phone || phone);
      setMessage(data.message || "Nomor HP berhasil disimpan.");
    } catch (err) {
      setError(true); setMessage(err instanceof Error ? err.message : "Nomor HP gagal disimpan.");
    } finally { setSaving(false); }
  }

  return (
    <section className="mt-8 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_3px_16px_rgba(15,23,42,0.03)] sm:p-7">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700"><Phone size={17}/></span>
        <div><h2 className="text-sm font-semibold text-slate-900">Nomor HP</h2><p className="mt-1 text-xs text-slate-500">Digunakan untuk informasi kontak dan checkout.</p></div>
      </div>
      <form onSubmit={savePhone} className="mt-6">
        <label htmlFor="account-phone" className="mb-2 block text-xs font-medium text-slate-700">Nomor WhatsApp / HP</label>
        <input id="account-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone}
          onChange={(event) => setPhone(event.target.value)} placeholder="081234567890" disabled={loading || saving}
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-500 disabled:bg-slate-50"/>
        <p className="mt-2 text-[11px] text-slate-400">Gunakan nomor Indonesia, misalnya 081234567890 atau 6281234567890.</p>
        {message && <p role="status" className={`mt-3 text-xs ${error ? "text-rose-600" : "text-emerald-700"}`}>{message}</p>}
        <button type="submit" disabled={loading || saving || !phone.trim()}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? <LoaderCircle size={14} className="animate-spin"/> : <Save size={14}/>}
          {saving ? "Menyimpan..." : "Simpan nomor HP"}
        </button>
      </form>
    </section>
  );
}
