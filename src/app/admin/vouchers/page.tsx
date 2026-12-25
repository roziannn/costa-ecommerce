import { and, desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/client";
import { stores, vouchers } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { createVoucher, updateVoucher, deleteVoucher } from "./actions";
import RupiahInput from "./rupiah-input";
import VoucherCreateModal from "./voucher-create-modal";
import { Badge } from "@/components/ui/badge";
import { VoucherValidityFields } from "./voucher-validity-fields";
import AdminFlashMessage from "@/components/admin/admin-flash-message";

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
    <label className="space-y-1 text-xs"><span>Minimum belanja (Rp)</span><RupiahInput name="minOrderAmount" defaultValue={voucher?.minOrderAmount ?? ""} placeholder="Tidak ada minimum"/></label>
    <label className="space-y-1 text-xs"><span>Maksimum belanja (Rp)</span><RupiahInput name="maxOrderAmount" defaultValue={voucher?.maxOrderAmount ?? ""} placeholder="Tidak ada maksimum"/></label>

    <div className="sm:col-span-2"><VoucherValidityFields startsAt={voucher?.startsAt} endsAt={voucher?.endsAt}/></div>
  </div>;
}
export default async function VouchersPage({ searchParams }: { searchParams: Promise<{ created?: string; updated?: string; deleted?: string; error?: string }> }) {
  const params = await searchParams; const store = await getStore();
  const rows = await db.select().from(vouchers).where(eq(vouchers.storeId, store.id)).orderBy(desc(vouchers.createdAt));
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-xl font-semibold tracking-tight text-foreground">Daftar voucher ({rows.length})</h1><p className="mt-1 text-xs text-muted-foreground">Kelola kode promo, diskon, ketentuan belanja, kuota, dan periode berlaku.</p></div>
      <VoucherCreateModal>
        <form action={createVoucher} className="space-y-4">
          <VoucherFields/>
          <div className="flex justify-end border-t border-border pt-4">
            <button className="h-10 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:opacity-90">Simpan voucher</button>
          </div>
        </form>
      </VoucherCreateModal>
    </div>
    {params.created && <AdminFlashMessage message="Voucher berhasil dibuat."/>}
    {params.updated && <AdminFlashMessage message="Voucher berhasil diperbarui."/>}
    {params.deleted && <AdminFlashMessage message="Voucher berhasil dihapus."/>}
    {params.error && <AdminFlashMessage variant="error" message={params.error === "duplicate" ? "Kode voucher sudah digunakan." : "Data voucher tidak valid."}/>}
    <section className="space-y-4">
      {rows.length === 0 && <p className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-muted-foreground">Belum ada voucher.</p>}
      {rows.map(v => <details key={v.id} className="rounded-lg border border-border bg-card p-4"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3"><span><b className="text-sm">{v.code}</b><span className="ml-3 text-xs text-muted-foreground">{v.discountType === "percent" ? v.value+"%" : money(v.value)} · Terpakai {v.usageCount}{v.usageLimit ? "/"+v.usageLimit : ""}</span></span><Badge variant={v.isActive ? "success" : "secondary"}>{v.isActive ? "Aktif" : "Nonaktif"}</Badge></summary>
        <form action={updateVoucher} className="mt-4 space-y-4 border-t border-border pt-4"><input type="hidden" name="id" value={v.id}/><VoucherFields voucher={v}/><label className="flex items-center gap-2 text-xs"><input type="checkbox" name="isActive" defaultChecked={v.isActive}/> Aktifkan voucher</label><button className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground">Simpan perubahan</button></form>
        <form action={deleteVoucher} className="mt-2"><input type="hidden" name="id" value={v.id}/><button className="text-xs text-destructive underline">Hapus voucher</button></form>
      </details>)}
    </section>
  </div>;
}
