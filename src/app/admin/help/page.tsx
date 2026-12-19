import { and, asc, count, desc, eq } from "drizzle-orm";
import { CircleHelp, Plus, ExternalLink } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/client";
import { helpFaqs, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import HelpFaqCreateButton from "@/components/admin/help-faq-create-button";
import { Button } from "@/components/ui/button";
import AdminFlashMessage from "@/components/admin/admin-flash-message";
import { saveHelpFaq, deleteHelpFaq } from "./actions";

async function getStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.read")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found.");
  return store;
}

export default async function HelpAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  const [store, params] = await Promise.all([getStore(), searchParams]);
  const rows = await db.select().from(helpFaqs).where(eq(helpFaqs.storeId, store.id)).orderBy(asc(helpFaqs.sortOrder), desc(helpFaqs.updatedAt));
  const activeCount = rows.filter((row) => row.isActive).length;
  const groupedRows = rows.reduce<Record<string, typeof rows>>((groups, row) => {
    (groups[row.category] ??= []).push(row);
    return groups;
  }, {});
  const categories = Object.entries(groupedRows);
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-xl font-semibold tracking-tight">Bantuan</h1><p className="mt-1 text-xs text-muted-foreground">Kelola pertanyaan dan jawaban yang tampil di halaman Pusat Bantuan Costa.</p></div>
      <div className="flex items-center gap-3"><Link href="/help" target="_blank" className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground">Lihat halaman <ExternalLink size={14}/></Link><HelpFaqCreateButton /></div>
    </div>
    {params.saved && <AdminFlashMessage message="FAQ berhasil disimpan."/>}
    {params.deleted && <AdminFlashMessage message="FAQ berhasil dihapus."/>}
    {params.error && <AdminFlashMessage variant="error" message="Data FAQ tidak valid atau tidak ditemukan."/>}
    <div className="grid gap-3 sm:grid-cols-3">
      <Card className="p-4"><p className="text-xs text-muted-foreground">Total pertanyaan</p><p className="mt-2 text-2xl font-semibold">{rows.length}</p></Card>
      <Card className="p-4"><p className="text-xs text-muted-foreground">Ditampilkan</p><p className="mt-2 text-2xl font-semibold">{activeCount}</p></Card>
      <Card className="p-4"><p className="text-xs text-muted-foreground">Disembunyikan</p><p className="mt-2 text-2xl font-semibold">{rows.length-activeCount}</p></Card>
    </div>
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4"><h2 className="text-sm font-semibold">Daftar FAQ</h2><p className="mt-1 text-[11px] text-muted-foreground">{rows.length} pertanyaan tersimpan</p></div>
      {rows.length ? <div className="divide-y divide-border">{categories.map(([category, categoryRows]) => <section key={category} className="border-b border-border last:border-b-0">
        <div className="flex items-center justify-between gap-3 bg-muted/40 px-5 py-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">{category}</h3>
          <Badge variant="secondary">{categoryRows.length} pertanyaan</Badge>
        </div>
        <div className="divide-y divide-border">{categoryRows.map((row) => <details key={row.id} className="group px-5 py-4">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
          <div className="min-w-0"><p className="text-sm font-semibold">{row.question}</p><p className="mt-1 text-[11px] text-muted-foreground">{row.category} · Urutan {row.sortOrder}</p></div>
          <Badge variant={row.isActive ? "success" : "secondary"}>{row.isActive ? "Aktif" : "Nonaktif"}</Badge>
        </summary>
        <form action={saveHelpFaq} className="mt-4 grid gap-3 rounded-xl bg-muted/50 p-4 md:grid-cols-2">
          <input type="hidden" name="faqId" value={row.id}/>
          <label className="grid gap-1.5 text-xs font-medium">Kategori bantuan<Select name="category" defaultValue={row.category} required><option value="Pesanan &amp; Pembayaran">Pesanan &amp; Pembayaran</option><option value="Pengiriman">Pengiriman</option><option value="Produk">Produk</option><option value="Pengembalian &amp; Penukaran">Pengembalian &amp; Penukaran</option><option value="Akun">Akun</option><option value="Promo &amp; Voucher">Promo &amp; Voucher</option><option value="Lainnya">Lainnya</option>{!["Pesanan & Pembayaran","Pengiriman","Produk","Pengembalian & Penukaran","Akun","Promo & Voucher","Lainnya"].includes(row.category) && <option value={row.category}>{row.category}</option>}</Select></label>
          <label className="grid gap-1.5 text-xs font-medium">Urutan tampil<Input name="sortOrder" type="number" min="0" defaultValue={row.sortOrder} required/></label>
          <label className="grid gap-1.5 text-xs font-medium md:col-span-2">Pertanyaan<Input name="question" defaultValue={row.question} required maxLength={500}/></label>
          <label className="grid gap-1.5 text-xs font-medium md:col-span-2">Jawaban<Textarea name="answer" rows={4} defaultValue={row.answer} required maxLength={10000}/></label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" name="isActive" defaultChecked={row.isActive} className="accent-slate-900"/> Tampilkan di halaman Bantuan</label>
          <div className="flex flex-wrap items-center gap-2 md:col-span-2"><Button type="submit" size="sm">Simpan perubahan</Button></div>
        </form>
        <form action={deleteHelpFaq} className="mt-2 flex justify-end"><input type="hidden" name="faqId" value={row.id}/><button type="submit" className="text-xs font-medium text-destructive hover:underline" formAction={deleteHelpFaq}>Hapus pertanyaan</button></form>
      </details>)}</div>
      </section>)}</div> : <div className="px-6 py-14 text-center"><CircleHelp size={25} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-semibold">Belum ada FAQ</p><p className="mt-1 text-xs text-muted-foreground">Tambahkan pertanyaan pertama untuk halaman Bantuan.</p></div>}
    </Card>
  </div>;
}
