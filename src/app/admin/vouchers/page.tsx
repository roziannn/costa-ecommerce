import { and, desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/client";
import { stores, vouchers } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { createVoucher, updateVoucher, deleteVoucher } from "./actions";

async function getStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.read")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found");
  return store;
}
const money = (v: string | null) => v === null ? "Tanpa batas" : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(v));
function VoucherFields({ voucher }: { voucher?: typeof vouchers.$inferSelect }) {
  return <div className="grid gap-3 sm:grid-cols-2">
    <label className="space-y-1 text-xs"><span>Kode voucher</span><input name="code" required defaultValue={voucher?.code} placeholder="COSTA10" className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
    <label className="space-y-1 text-xs"><span>Jenis diskon</span><select name="discountType" defaultValue={voucher?.discountType ?? "fixed"} className="h-10 w-full rounded-md border border-border bg-background px-3"><option value="fixed">Potongan nominal (Rp)</option><option value="percent">Persentase (%)</option></select></label>
    <label className="space-y-1 text-xs"><span>Nilai diskon</span><input name="value" required type="number" min="1" step="1" defaultValue={voucher?.value} className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
    <label className="space-y-1 text-xs"><span>Kuota penggunaan (opsional)</span><input name="usageLimit" type="number" min="1" defaultValue={voucher?.usageLimit ?? ""} placeholder="Tidak dibatasi" className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
    <label className="space-y-1 text-xs"><span>Minimum belanja (Rp)</span><input name="minOrderAmount" type="number" min="0" defaultValue={voucher?.minOrderAmount ?? ""} placeholder="Tidak ada minimum" className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
    <label className="space-y-1 text-xs"><span>Maksimum belanja (Rp)</span><input name="maxOrderAmount" type="number" min="0" defaultValue={voucher?.maxOrderAmount ?? ""} placeholder="Tidak ada maksimum" className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
    <label className="space-y-1 text-xs"><span>Mulai berlaku</span><input name="startsAt" type="datetime-local" defaultValue={voucher?.startsAt ? new Date(voucher.startsAt.getTime()-voucher.startsAt.getTimezoneOffset()*60000).toISOString().slice(0,16) : ""} className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
    <label className="space-y-1 text-xs"><span>Berakhir</span><input name="endsAt" type="datetime-local" defaultValue={voucher?.endsAt ? new Date(voucher.endsAt.getTime()-voucher.endsAt.getTimezoneOffset()*60000).toISOString().slice(0,16) : ""} className="h-10 w-full rounded-md border border-border bg-background px-3"/></label>
  </div>;
}
export default async function VouchersPage({ searchParams }: { searchParams: Promise<{ created?: string; updated?: string; deleted?: string; error?: string }> }) {
  const params = await searchParams; const store = await getStore();
  const rows = await db.select().from(vouchers).where(eq(vouchers.storeId, store.id)).orderBy(desc(vouchers.createdAt));
  return <div className="space-y-6">
    <div><h1 className="text-xl font-semibold">Voucher</h1><p className="mt-1 text-xs text-muted-foreground">Kelola kode promo, diskon, ketentuan belanja, kuota, dan periode berlaku.</p></div>
    {params.created && <p className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-700">Voucher berhasil dibuat.</p>}
    {params.updated && <p className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-700">Voucher berhasil diperbarui.</p>}
    {params.deleted && <p className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-700">Voucher dihapus.</p>}
    {params.error && <p className="rounded-md bg-rose-50 p-3 text-xs text-rose-700">{params.error === "duplicate" ? "Kode voucher sudah digunakan." : "Data voucher tidak valid."}</p>}
    <section className="rounded-lg border border-border bg-card p-5"><h2 className="mb-4 text-sm font-semibold">Tambah voucher</h2><form action={createVoucher} className="space-y-4"><VoucherFields/><button className="h-10 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground">Simpan voucher</button></form></section>
    <section className="space-y-4"><h2 className="text-sm font-semibold">Daftar voucher ({rows.length})</h2>
      {rows.length === 0 && <p className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-muted-foreground">Belum ada voucher.</p>}
      {rows.map(v => <details key={v.id} className="rounded-lg border border-border bg-card p-4"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3"><span><b className="text-sm">{v.code}</b><span className="ml-3 text-xs text-muted-foreground">{v.discountType === "percent" ? v.value+"%" : money(v.value)} · Terpakai {v.usageCount}{v.usageLimit ? "/"+v.usageLimit : ""}</span></span><span className={"text-xs "+(v.isActive ? "text-emerald-700" : "text-muted-foreground")}>{v.isActive ? "Aktif" : "Nonaktif"}</span></summary>
        <form action={updateVoucher} className="mt-4 space-y-4 border-t border-border pt-4"><input type="hidden" name="id" value={v.id}/><VoucherFields voucher={v}/><label className="flex items-center gap-2 text-xs"><input type="checkbox" name="isActive" defaultChecked={v.isActive}/> Aktifkan voucher</label><button className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground">Simpan perubahan</button></form>
        <form action={deleteVoucher} className="mt-2"><input type="hidden" name="id" value={v.id}/><button className="text-xs text-destructive underline">Hapus voucher</button></form>
      </details>)}
    </section>
  </div>;
}
