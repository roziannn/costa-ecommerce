"use client";

import { useState } from "react";

type RoleOption = { id: string; name: string; code: string };

export function InviteAdminModal({ roles }: { roles: RoleOption[] }) {
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const form=new FormData(event.currentTarget);
    try {
      const response=await fetch("/api/admin/invitations",{method:"POST",body:form});
      const result=await response.json() as {message?:string};
      if(!response.ok) throw new Error(result.message || "Undangan gagal dikirim.");
      setMessage(result.message || "Undangan berhasil dikirim.");
      event.currentTarget.reset();
    } catch(cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan.");
    } finally { setBusy(false); }
  }

  return <>
    <button type="button" onClick={()=>{setOpen(true);setMessage("");setError("");}} className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"><span aria-hidden>＋</span> Tambah User</button>
    {open && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
      <section role="dialog" aria-modal="true" aria-labelledby="invite-admin-title" className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4"><div><h2 id="invite-admin-title" className="text-base font-semibold">Undang admin</h2><p className="mt-1 text-xs text-muted-foreground">Undangan registrasi akan dikirim ke email dan ditautkan ke role yang dipilih.</p></div><button type="button" onClick={()=>setOpen(false)} aria-label="Tutup" className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-accent">✕</button></div>
        {message && <p role="status" className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">{message}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm">{error}</p>}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block space-y-1.5 text-sm font-medium">Email<input name="email" type="email" required maxLength={255} placeholder="nama@email.com" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"/></label>
          <label className="block space-y-1.5 text-sm font-medium">Role<select name="roleId" required defaultValue="" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"><option value="" disabled>Pilih role</option>{roles.filter(r=>r.code!=="store_admin").map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
          <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" onClick={()=>setOpen(false)} className="h-9 rounded-lg border border-border px-4 text-sm hover:bg-accent">Tutup</button><button disabled={busy || roles.every(r=>r.code==="store_admin")} type="submit" className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">{busy?"Mengirim...":"Kirim undangan"}</button></div>
        </form>
      </section>
    </div>}
  </>;
}
