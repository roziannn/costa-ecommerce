"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Download, FileJson, LoaderCircle, ShieldCheck, Upload } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function BackupRestorePanel() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const submitRestore = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || confirmation !== "RESTORE" || submitting) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const form = new FormData();
      form.set("backupFile", file);
      form.set("confirmation", confirmation);
      const response = await fetch("/api/admin/backup", { method: "POST", body: form });
      const result = await response.json() as { success?: boolean; message?: string; error?: string; restoredRows?: number };
      if (!response.ok || !result.success) throw new Error(result.error || "Restore gagal diproses.");
      setFeedback({ type: "success", message: `${result.message} ${result.restoredRows?.toLocaleString("id-ID") ?? 0} baris data dipulihkan.` });
      setFile(null);
      setConfirmation("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : "Terjadi kesalahan saat restore." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <div className="flex items-start gap-4 border-b border-border px-5 py-5 sm:px-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"><Download size={19}/></span>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Create backup</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Unduh salinan data toko dalam format JSON. File ini dapat digunakan untuk memulihkan data ke store dengan slug yang sama.</p>
          </div>
        </div>
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><FileJson size={16}/> Costa Commerce backup · JSON</div>
          <a href="/api/admin/backup" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90">
            <Download size={15}/> Download backup
          </a>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-start gap-4 border-b border-border px-5 py-5 sm:px-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"><Upload size={19}/></span>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Restore backup</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Pulihkan data toko dari file backup Costa Commerce yang sebelumnya diunduh.</p>
          </div>
        </div>
        <form onSubmit={submitRestore} className="space-y-5 px-5 py-5 sm:px-6">
          <label className="grid gap-2 text-xs font-medium text-foreground">
            Backup file (.json)
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(event) => { setFile(event.target.files?.[0] ?? null); setFeedback(null); }}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-xs file:font-semibold"
            />
            <span className="font-normal text-muted-foreground">Maksimal 30 MB. Hanya backup Costa Commerce versi yang didukung.</span>
          </label>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-600"/>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-foreground">Restore akan mengganti data toko saat ini</p>
                <p className="text-xs leading-5 text-muted-foreground">Data katalog, pelanggan, pesanan, pembayaran, pengiriman, konten, dan pengaturan yang termasuk dalam backup akan dipulihkan. Buat backup terbaru sebelum melanjutkan.</p>
              </div>
            </div>
          </div>

          <label className="grid max-w-sm gap-2 text-xs font-medium text-foreground">
            Ketik RESTORE untuk konfirmasi
            <input
              type="text"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="RESTORE"
              autoComplete="off"
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
            />
          </label>

          {feedback && (
            <div role="status" className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${feedback.type === "success" ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300" : "border-rose-500/30 bg-rose-500/5 text-rose-700 dark:text-rose-300"}`}>
              {feedback.type === "success" ? <CheckCircle2 size={15} className="mt-0.5 shrink-0"/> : <AlertTriangle size={15} className="mt-0.5 shrink-0"/>}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <span className="inline-flex items-center gap-2 text-[11px] text-muted-foreground"><ShieldCheck size={14}/> Proses berjalan dalam database transaction</span>
            <button
              type="submit"
              disabled={!file || confirmation !== "RESTORE" || submitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? <><LoaderCircle size={15} className="animate-spin"/> Restoring...</> : <><Upload size={15}/> Restore backup</>}
            </button>
          </div>
        </form>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">Backup coverage & notes</h2>
        <div className="mt-3 space-y-2 text-xs leading-5 text-muted-foreground">
          <p>Backup mencakup data store seperti katalog, stok, pelanggan, keranjang, pesanan, pembayaran, voucher, pengiriman, halaman, artikel, ulasan, analytics, dan pengaturan toko.</p>
          <p>Data akun admin, password, session login, dan token autentikasi tidak disertakan. Secret/API key pada konfigurasi payment dan shipping dihapus dari file backup. Integrasi yang memiliki secret akan dinonaktifkan dan perlu diatur ulang sebelum diaktifkan kembali.</p>
          <p>File gambar dan dokumen fisik di object storage tidak disalin ke JSON; backup menyimpan referensi dan URL aset yang sudah ada.</p>
          <p>Restore hanya menerima backup dengan slug store yang sama. Seluruh pemulihan dijalankan dalam satu transaksi database agar perubahan dibatalkan saat proses gagal.</p>
        </div>
      </Card>
    </div>
  );
}
