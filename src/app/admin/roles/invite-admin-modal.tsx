"use client";

import { useEffect, useState } from "react";

type RoleOption = { id: string; name: string; code: string };
type Member = { id: string; email: string; name: string | null; status: string; createdAt: string };
type CreateResult = { message?: string; temporaryPassword?: string };

export function InviteAdminModal({ role, adminEmail }: { role: RoleOption; adminEmail: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [confirmMember, setConfirmMember] = useState<Member | null>(null);
  const [adminPassword, setAdminPassword] = useState("");
  const [statusError, setStatusError] = useState("");
  const [resetMember, setResetMember] = useState<Member | null>(null);
  const [resetAdminPassword, setResetAdminPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [resetTemporaryPassword, setResetTemporaryPassword] = useState("");

  async function loadMembers() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/invitations?roleId=" + encodeURIComponent(role.id), { cache: "no-store" });
      const result = await response.json() as { users?: Member[]; message?: string };
      if (!response.ok) throw new Error(result.message || "Daftar user gagal dimuat.");
      setMembers(result.users || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Daftar user gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (open) void loadMembers(); }, [open]);

  async function toggleStatus(member: Member) {
    setConfirmMember(member);
    setAdminPassword("");
    setStatusError("");
  }

  async function confirmToggleStatus() {
    if (!confirmMember) return;
    const member = confirmMember;
    const nextStatus = member.status === "Aktif" ? "inactive" : "active";
    setStatusBusyId(member.id);
    setStatusError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/invitations?roleId=" + encodeURIComponent(role.id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: member.id, status: nextStatus, adminPassword }),
      });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message || "Status user gagal diubah.");
      setMessage(result.message || "Status user berhasil diubah.");
      setConfirmMember(null);
      setAdminPassword("");
      await loadMembers();
    } catch (cause) {
      setStatusError(cause instanceof Error ? cause.message : "Status user gagal diubah.");
    } finally {
      setStatusBusyId(null);
    }
  }

  async function confirmResetPassword() {
    if (!resetMember) return;
    setResetBusy(true);
    setResetError("");
    try {
      const response = await fetch("/api/admin/invitations?roleId=" + encodeURIComponent(role.id), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: resetMember.id, adminPassword: resetAdminPassword }),
      });
      const result = await response.json() as { message?: string; temporaryPassword?: string };
      if (!response.ok) throw new Error(result.message || "Reset password gagal.");
      setResetTemporaryPassword(result.temporaryPassword || "");
      setResetAdminPassword("");
    } catch (cause) {
      setResetError(cause instanceof Error ? cause.message : "Reset password gagal.");
    } finally {
      setResetBusy(false);
    }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setTemporaryPassword("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    form.set("roleId", role.id);
    try {
      const response = await fetch("/api/admin/invitations", { method: "POST", body: form });
      const result = await response.json() as CreateResult;
      if (!response.ok) throw new Error(result.message || "User gagal ditambahkan.");
      setMessage(result.message || "User berhasil ditambahkan.");
      setTemporaryPassword(result.temporaryPassword || "");
      formElement.reset();
      await loadMembers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" onClick={() => { setOpen(true); setMessage(""); setError(""); setTemporaryPassword(""); }} aria-label={"Tambah user ke role " + role.name} title="Tambah user" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-base text-muted-foreground transition hover:bg-accent hover:text-foreground"><span aria-hidden>＋</span></button>

    {resetMember && <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="reset-password-title" className="w-full max-w-md rounded-xl border border-border bg-card p-5 text-left shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div><h3 id="reset-password-title" className="text-left text-base font-semibold">Reset password user</h3><p className="mt-1 text-left text-sm text-muted-foreground">Password akun <strong className="font-semibold text-foreground">{resetMember.email}</strong> akan diganti dengan password sementara yang baru.</p></div>
          <button type="button" onClick={() => { setResetMember(null); setResetAdminPassword(""); setResetError(""); setResetTemporaryPassword(""); }} className="rounded-md px-2 py-1 text-muted-foreground hover:bg-accent" aria-label="Tutup">✕</button>
        </div>
        {resetError && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-left text-sm text-destructive">{resetError}</p>}
        {resetTemporaryPassword ? <div className="mt-4 rounded-lg border border-border bg-muted/40 p-3"><p className="text-sm font-normal">Password sementara baru</p><div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 break-all text-sm">{resetTemporaryPassword}</code><button type="button" onClick={() => void navigator.clipboard.writeText(resetTemporaryPassword)} className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-accent">Salin</button></div><div role="status" className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">Simpan dan berikan password ini secara aman kepada pemilik akun. Password hanya ditampilkan sekali.</div></div> : <div className="mt-4 space-y-3">
          <label className="block space-y-1.5 text-left text-sm font-medium">Email admin yang sedang login<input value={adminEmail} readOnly className="h-10 w-full rounded-lg border border-input bg-muted px-3 text-sm font-normal text-muted-foreground" /></label>
          <label className="block space-y-1.5 text-left text-sm font-medium">Konfirmasi password admin<input type="password" autoComplete="current-password" value={resetAdminPassword} onChange={event => setResetAdminPassword(event.target.value)} placeholder="Masukkan password admin" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring" /></label>
        </div>}
        <div className="mt-5 flex justify-start gap-2"><button type="button" onClick={() => { setResetMember(null); setResetAdminPassword(""); setResetError(""); setResetTemporaryPassword(""); }} className="h-9 rounded-lg border border-border px-4 text-sm hover:bg-accent">{resetTemporaryPassword ? "Tutup" : "Batal"}</button>{!resetTemporaryPassword && <button type="button" disabled={!resetAdminPassword || resetBusy} onClick={() => void confirmResetPassword()} className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">{resetBusy ? "Memproses..." : "Reset password"}</button>}</div>
      </section>
    </div>}
    {confirmMember && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="confirm-status-title" className="w-full max-w-md rounded-xl border border-border bg-card p-5 text-left shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="confirm-status-title" className="text-left text-base font-semibold">Konfirmasi perubahan status</h3>
            <p className="mt-1 text-left text-sm text-muted-foreground">{confirmMember.status === "Aktif" ? <>Akun user <strong className="font-semibold text-foreground">{confirmMember.email}</strong> akan dinonaktifkan dan tidak bisa login melalui role mana pun.</> : <>Akun user <strong className="font-semibold text-foreground">{confirmMember.email}</strong> akan diaktifkan kembali.</>}</p>
          </div>
          <button type="button" onClick={() => { setConfirmMember(null); setAdminPassword(""); setStatusError(""); }} className="rounded-md px-2 py-1 text-muted-foreground hover:bg-accent" aria-label="Tutup">✕</button>
        </div>
        {statusError && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-left text-sm text-destructive">{statusError}</p>}
        <div className="mt-4 space-y-3">
          <label className="block space-y-1.5 text-left text-sm font-medium">Email admin yang sedang login
            <input value={adminEmail} readOnly className="h-10 w-full rounded-lg border border-input bg-muted px-3 text-sm font-normal text-muted-foreground" />
          </label>
          <label className="block space-y-1.5 text-left text-sm font-medium">Konfirmasi password admin
            <input type="password" autoComplete="current-password" value={adminPassword} onChange={event => setAdminPassword(event.target.value)} onKeyDown={event => { if (event.key === "Enter") void confirmToggleStatus(); }} placeholder="Masukkan password admin" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring" />
          </label>
        </div>
        <div className="mt-5 flex justify-start gap-2">
          <button type="button" onClick={() => { setConfirmMember(null); setAdminPassword(""); setStatusError(""); }} className="h-9 rounded-lg border border-border px-4 text-sm hover:bg-accent">Batal</button>
          <button type="button" disabled={!adminPassword || statusBusyId === confirmMember.id} onClick={() => void confirmToggleStatus()} className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">{statusBusyId === confirmMember.id ? "Memproses..." : "Konfirmasi"}</button>
        </div>
      </section>
    </div>}

    {open && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="invite-admin-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 text-left">
            <h2 id="invite-admin-title" className="text-left text-base font-semibold">Tambah user · {role.name}</h2>
            <p className="mt-1 text-left text-xs text-muted-foreground">Buat akun baru atau tambahkan user terdaftar ke role ini. Tidak ada email yang dikirim.</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Tutup" className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-accent">✕</button>
        </div>
        {message && <p role="status" className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">{message}</p>}
        {temporaryPassword && <div className="mt-3 rounded-lg border border-border bg-muted/40 p-3">
          <p className="text-xs font-semibold">Password sementara (hanya ditampilkan sekarang)</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all text-sm">{temporaryPassword}</code>
            <button type="button" onClick={() => void navigator.clipboard.writeText(temporaryPassword)} className="shrink-0 rounded-md border border-border px-3 py-1.5 text-xs hover:bg-accent">Salin</button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Simpan dan berikan password ini secara aman kepada pemilik akun. Password tidak dapat ditampilkan kembali.</p>
        </div>}
        {error && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm">{error}</p>}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block space-y-1.5 text-left text-sm font-medium">Nama lengkap
            <input name="fullName" type="text" required minLength={2} maxLength={160} placeholder="Nama user" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <label className="block space-y-1.5 text-left text-sm font-medium">Email
            <input name="email" type="email" required maxLength={255} placeholder="nama@email.com" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <div className="flex justify-end">
            <button disabled={busy} type="submit" className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">{busy ? "Menyimpan..." : "Buat / tambahkan user"}</button>
          </div>
        </form>
        <div className="mt-5 border-t border-border pt-4">
          <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold">Daftar user</h3><span className="text-xs text-muted-foreground">{members.length} user</span></div>
          {loading ? <p className="py-5 text-center text-sm text-muted-foreground">Memuat daftar user...</p> : members.length ? <ul className="divide-y divide-border rounded-lg border border-border">{members.map(member => <li key={member.id} className="flex items-center justify-between gap-3 px-3 py-3">
            <div className="min-w-0"><p className="truncate text-sm font-medium">{member.name || member.email}</p>{member.name && <p className="truncate text-xs text-muted-foreground">{member.email}</p>}</div>
            <div className="flex shrink-0 items-center gap-2">
              <span className={"rounded-full px-2 py-1 text-[10px] font-medium " + (member.status === "Aktif" ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600")}>{member.status}</span>
              
              <button
                type="button"
                role="switch"
                aria-checked={member.status === "Aktif"}
                aria-label={(member.status === "Aktif" ? "Nonaktifkan " : "Aktifkan ") + (member.name || member.email)}
                disabled={statusBusyId === member.id}
                onClick={() => void toggleStatus(member)}
                className={"relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 " + (member.status === "Aktif" ? "bg-emerald-500" : "bg-muted-foreground/30")}
              >
                <span className={"inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform " + (member.status === "Aktif" ? "translate-x-[22px]" : "translate-x-0.5")} />
              </button>
              <button type="button" title="Reset password" aria-label={"Reset password " + (member.name || member.email)} onClick={() => { setResetMember(member); setResetAdminPassword(""); setResetError(""); setResetTemporaryPassword(""); }} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-accent hover:text-foreground"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="15" r="4" /><path d="m10.8 12.2 8.7-8.7 2.2 2.2-2 2 1.6 1.6-2.1 2.1-1.6-1.6-4 4" /></svg></button>
            </div>
          </li>)}</ul> : <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">Belum ada user untuk role ini.</p>}
        </div>
      </section>
    </div>}
  </>;
}
