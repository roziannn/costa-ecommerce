"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { stores, vouchers } from "@/db/schema";

export type CheckoutVoucher = {
  id: string; code: string; discountType: string; value: number; minOrderAmount: number | null; maxOrderAmount: number | null;
  startsAt: string | null; endsAt: string | null;
};

export async function getCheckoutVouchers(): Promise<CheckoutVoucher[]> {
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  if (!store) return [];
  const now = new Date();
  const rows = await db.select({
    id: vouchers.id, code: vouchers.code, discountType: vouchers.discountType, value: vouchers.value, minOrderAmount: vouchers.minOrderAmount, maxOrderAmount: vouchers.maxOrderAmount,
    usageLimit: vouchers.usageLimit, usageCount: vouchers.usageCount, startsAt: vouchers.startsAt, endsAt: vouchers.endsAt,
  }).from(vouchers).where(and(eq(vouchers.storeId, store.id), eq(vouchers.isActive, true)));
  return rows.filter((v) =>
    (!v.startsAt || v.startsAt <= now) && (!v.endsAt || v.endsAt >= now) &&
    (v.usageLimit === null || Number(v.usageCount) < Number(v.usageLimit))
  ).map(({ id, code, discountType, value, minOrderAmount, maxOrderAmount, startsAt, endsAt }) => ({
    id, code, discountType, value: Number(value), minOrderAmount: minOrderAmount === null ? null : Number(minOrderAmount), maxOrderAmount: maxOrderAmount === null ? null : Number(maxOrderAmount),
    startsAt: startsAt?.toISOString() ?? null, endsAt: endsAt?.toISOString() ?? null,
  }));
}
