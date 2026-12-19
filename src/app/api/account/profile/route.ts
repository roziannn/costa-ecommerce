import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull, or } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { customers, stores } from "@/db/schema";
import { ensureCurrentUser } from "@/lib/auth/ensure-current-user";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STORE_SLUG = "costa-demo";

async function getAccountContext() {
  const { userId } = await auth();
  if (!userId) return { response: NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 }) };

  const user = await ensureCurrentUser();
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

    const body = await request.json() as { phone?: unknown };
    const raw = String(body.phone ?? "").trim();
    const digits = raw.replace(/\\D/g, "");
    const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits.startsWith("8") ? `62${digits}` : digits;
    if (!/^62[0-9]{8,13}$/.test(phone)) {
      return NextResponse.json({ message: "Masukkan nomor HP Indonesia yang valid, contoh 081234567890." }, { status: 422 });
    }

    const [existingByUser] = await db.select({ id: customers.id }).from(customers)
      .where(and(eq(customers.storeId, context.store.id), eq(customers.userId, context.user.id))).limit(1);

    if (existingByUser) {
      await db.update(customers).set({ phone, updatedAt: new Date() }).where(eq(customers.id, existingByUser.id));
    } else {
      const [existingByEmail] = await db.select({ id: customers.id, userId: customers.userId })
        .from(customers).where(and(eq(customers.storeId, context.store.id), eq(customers.email, context.user.email))).limit(1);
      if (existingByEmail?.userId && existingByEmail.userId !== context.user.id) {
        return NextResponse.json({ message: "Data pelanggan terhubung ke akun lain. Hubungi admin." }, { status: 409 });
      }
      if (existingByEmail) {
        await db.update(customers).set({ userId: context.user.id, fullName: context.user.fullName ?? "Pelanggan", phone, updatedAt: new Date() })
          .where(eq(customers.id, existingByEmail.id));
      } else {
        await db.insert(customers).values({
          storeId: context.store.id, userId: context.user.id, email: context.user.email,
          fullName: context.user.fullName ?? "Pelanggan", phone, status: "active",
        });
      }
    }

    return NextResponse.json({ message: "Nomor HP berhasil disimpan.", phone });
  } catch (error) {
    console.error("[account-profile][put]", error);
    return NextResponse.json({ message: "Nomor HP gagal disimpan. Coba lagi." }, { status: 500 });
  }
}
