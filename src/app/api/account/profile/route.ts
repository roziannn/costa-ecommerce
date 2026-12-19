import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db/client";
import { customers, stores, users } from "@/db/schema";
import { getCustomerSession } from "@/lib/auth/customer-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STORE_SLUG = "costa-demo";

async function getAccountContext() {
  const user = await getCustomerSession();
  if (!user) return { response: NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 }) };
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, STORE_SLUG), eq(stores.status, "active"))).limit(1);
  if (!store) return { response: NextResponse.json({ message: "Toko tidak ditemukan." }, { status: 404 }) };
  return { user, store };
}

export async function GET() {
  try {
    const context = await getAccountContext();
    if ("response" in context) return context.response;
    const [customer] = await db.select({ phone: customers.phone }).from(customers)
      .where(and(eq(customers.storeId, context.store.id), eq(customers.userId, context.user.id))).limit(1);
    return NextResponse.json({ phone: customer?.phone ?? "" });
  } catch (error) {
    console.error("[account-profile][get]", error);
    return NextResponse.json({ message: "Profil tidak dapat dimuat. Coba lagi." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const context = await getAccountContext();
    if ("response" in context) return context.response;
    const body = await request.json() as { phone?: unknown; fullName?: unknown };
    const updates: { phone?: string; fullName?: string } = {};

    if (body.fullName !== undefined) {
      const fullName = String(body.fullName).trim();
      if (fullName.length < 2 || fullName.length > 160) {
        return NextResponse.json({ message: "Nama lengkap harus terdiri dari 2–160 karakter." }, { status: 422 });
      }
      updates.fullName = fullName;
    }

    if (body.phone !== undefined) {
      const raw = String(body.phone ?? "").trim();
      const digits = raw.replace(/\\D/g, "");
      const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits.startsWith("8") ? `62${digits}` : digits;
      if (!/^62[0-9]{8,13}$/.test(phone)) {
        return NextResponse.json({ message: "Masukkan nomor HP Indonesia yang valid, contoh 081234567890." }, { status: 422 });
      }
      updates.phone = phone;
    }

    if (updates.fullName === undefined && updates.phone === undefined) {
      return NextResponse.json({ message: "Tidak ada perubahan profil." }, { status: 400 });
    }

    const now = new Date();
    await db.transaction(async (tx) => {
      if (updates.fullName !== undefined) {
        await tx.update(users).set({ fullName: updates.fullName, updatedAt: now }).where(eq(users.id, context.user.id));
        await tx.update(customers).set({ fullName: updates.fullName, updatedAt: now })
          .where(and(eq(customers.storeId, context.store.id), eq(customers.userId, context.user.id)));
      }
      if (updates.phone !== undefined) {
        const [existingByUser] = await tx.select({ id: customers.id }).from(customers)
          .where(and(eq(customers.storeId, context.store.id), eq(customers.userId, context.user.id))).limit(1);
        if (existingByUser) {
          await tx.update(customers).set({ phone: updates.phone, updatedAt: now }).where(eq(customers.id, existingByUser.id));
        } else {
          await tx.insert(customers).values({
            storeId: context.store.id, userId: context.user.id, email: context.user.email,
            fullName: updates.fullName ?? context.user.fullName ?? "Pelanggan",
            phone: updates.phone, status: "active",
          });
        }
      }
    });

    return NextResponse.json({
      message: updates.fullName ? "Nama lengkap berhasil diperbarui." : "Nomor HP berhasil disimpan.",
      ...updates,
    });
  } catch (error) {
    console.error("[account-profile][put]", error);
    return NextResponse.json({ message: "Profil gagal disimpan. Coba lagi." }, { status: 500 });
  }
}
