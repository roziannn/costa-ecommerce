"use client";

import { useState } from "react";
import { createRole } from "./actions";

export function CreateRoleModal() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
      >
        <span aria-hidden>＋</span>
        Tambah role
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-role-title"
            className="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="create-role-title" className="text-base font-semibold">Tambah role baru</h2>
                <p className="mt-1 text-xs text-muted-foreground">Buat role, lalu atur akses menunya melalui tombol gear.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup modal" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground">✕</button>
            </div>

            <form action={createRole} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="role-name" className="text-sm font-medium">Nama role</label>
                <input id="role-name" name="name" required minLength={2} maxLength={120} placeholder="Contoh: Editor" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="role-code" className="text-sm font-medium">Kode role</label>
                <input id="role-code" name="code" required pattern="[a-z0-9][a-z0-9_-]{1,78}" placeholder="contoh: editor" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
                <p className="text-[11px] text-muted-foreground">Gunakan huruf kecil, angka, tanda hubung, atau underscore.</p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="role-description" className="text-sm font-medium">Deskripsi <span className="font-normal text-muted-foreground">(opsional)</span></label>
                <textarea id="role-description" name="description" maxLength={1000} rows={3} placeholder="Jelaskan tanggung jawab role ini..." className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg border border-border px-4 text-sm font-medium hover:bg-accent">Batal</button>
                <button type="submit" className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90">Simpan role</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
