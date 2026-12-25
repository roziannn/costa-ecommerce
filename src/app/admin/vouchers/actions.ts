"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { stores, vouchers, voucherUsages } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

async function getStore() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.manage")).store;
  if (!(await getDemoAdminSession())) redirect("/admin-login");
  const [store] = await db.select({ id: stores.id }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store not found");
  return store;
}
function parse(form: FormData) {
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  const discountType = String(form.get("discountType") ?? "");
  const value = Number(form.get("value"));
  const minRaw = String(form.get("minOrderAmount") ?? "").trim();
  const maxRaw = String(form.get("maxOrderAmount") ?? "").trim();
  const noExpiry = form.get("noExpiry") === "on";
  const startRaw = noExpiry ? "" : String(form.get("startsAt") ?? "").trim();
  const endRaw = noExpiry ? "" : String(form.get("endsAt") ?? "").trim();
  const usageRaw = String(form.get("usageLimit") ?? "").trim();
  const parseRupiah = (raw: string) => raw ? Number(raw.replace(/\\D/g, "")) : null;
  const minOrderAmount = parseRupiah(minRaw);
  const maxOrderAmount = parseRupiah(maxRaw);
  const startsAt = startRaw ? new Date(startRaw) : null;
  const endsAt = endRaw ? new Date(endRaw) : null;
  const usageLimit = usageRaw ? Number(usageRaw) : null;
  if (!/^[A-Z0-9_-]{3,80}$/.test(code) || !["fixed", "percent"].includes(discountType) ||
      !Number.isFinite(value) || value <= 0 || (discountType === "percent" && value > 100) ||
      (minOrderAmount !== null && (!Number.isFinite(minOrderAmount) || minOrderAmount < 0)) ||
      (maxOrderAmount !== null && (!Number.isFinite(maxOrderAmount) || maxOrderAmount < 0)) ||
      (minOrderAmount !== null && maxOrderAmount !== null && maxOrderAmount < minOrderAmount) ||
      (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) ||
      (startsAt && !Number.isFinite(startsAt.getTime())) || (endsAt && !Number.isFinite(endsAt.getTime())) ||
      (startsAt && endsAt && endsAt <= startsAt)) throw new Error("Data voucher tidak valid. Periksa kode, nilai diskon, nominal minimum/maksimum, kuota, dan periode.");
  return { code, discountType, value: String(value), minOrderAmount: minOrderAmount === null ? null : String(minOrderAmount), maxOrderAmount: maxOrderAmount === null ? null : String(maxOrderAmount), startsAt, endsAt, usageLimit: usageLimit === null ? null : String(usageLimit) };
}
export async function createVoucher(form: FormData) {
  const store = await getStore();
  try { await db.insert(vouchers).values({ storeId: store.id, ...parse(form), isActive: true }); }
  catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "23505") redirect("/admin/vouchers?error=duplicate"); throw error; }
  revalidatePath("/admin/vouchers"); revalidatePath("/checkout"); redirect("/admin/vouchers?created=1");
}
export async function updateVoucher(form: FormData) {
  const store = await getStore();
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin/vouchers?error=validation");
  try { await db.update(vouchers).set({ ...parse(form), isActive: form.get("isActive") === "on", updatedAt: new Date() }).where(and(eq(vouchers.id, id), eq(vouchers.storeId, store.id))); }
  catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "23505") redirect("/admin/vouchers?error=duplicate"); throw error; }
  revalidatePath("/admin/vouchers"); revalidatePath("/checkout"); redirect("/admin/vouchers?updated=1");
}
export async function deleteVoucher(form: FormData) {
  const store = await getStore();
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin/vouchers?error=validation");
  const [usage] = await db.select({ id: voucherUsages.id }).from(voucherUsages).where(eq(voucherUsages.voucherId, id)).limit(1);
  if (usage) await db.update(vouchers).set({ isActive: false, updatedAt: new Date() }).where(and(eq(vouchers.id, id), eq(vouchers.storeId, store.id)));
  else await db.delete(vouchers).where(and(eq(vouchers.id, id), eq(vouchers.storeId, store.id)));
  revalidatePath("/admin/vouchers"); revalidatePath("/checkout"); redirect("/admin/vouchers?deleted=1");
}
