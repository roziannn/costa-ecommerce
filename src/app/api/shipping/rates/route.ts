import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db/client";
import { cartItems, carts, products, stores, productVariants } from "@/db/schema";

const BASE_URL = "https://rajaongkir.komerce.id/api/v1";
const CART_COOKIE = "costa_cart";
const STORE_SLUG = "costa-demo";
const ALLOWED_COURIERS = ["jne", "sicepat", "ide", "sap", "jnt", "ninja", "tiki", "lion", "anteraja", "pos", "ncs", "rex", "rpx", "sentral", "star", "wahana", "spx"];

export async function POST(request: NextRequest) {
  const apiKey = process.env.RAJAONGKIR_API_KEY;
  const origin = process.env.RAJAONGKIR_ORIGIN_ID;
  if (!apiKey) return NextResponse.json({ message: "RAJAONGKIR_API_KEY belum dikonfigurasi di server." }, { status: 503 });
  if (!origin || !/^\\d+$/.test(origin)) {
    return NextResponse.json({ message: "ID asal gudang Tamansari belum diverifikasi. Atur RAJAONGKIR_ORIGIN_ID di .env.local." }, { status: 503 });
  }

  let body: { destinationId?: number };
  try { body = await request.json(); } catch {
    return NextResponse.json({ message: "Format permintaan tidak valid." }, { status: 400 });
  }

  const destinationId = Number(body.destinationId);
  if (!Number.isInteger(destinationId) || destinationId <= 0) {
    return NextResponse.json({ message: "Pilih alamat tujuan yang valid." }, { status: 400 });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(CART_COOKIE)?.value;
  if (!token) return NextResponse.json({ message: "Keranjang tidak ditemukan. Muat ulang halaman." }, { status: 409 });

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, STORE_SLUG), eq(stores.status, "active"))).limit(1);
  if (!store) return NextResponse.json({ message: "Toko tidak ditemukan." }, { status: 404 });

  const [cart] = await db.select({ id: carts.id }).from(carts)
    .where(and(eq(carts.storeId, store.id), eq(carts.guestTokenHash, tokenHash), eq(carts.status, "active"))).limit(1);
  if (!cart) return NextResponse.json({ message: "Keranjang tidak ditemukan. Muat ulang halaman." }, { status: 409 });

  const cartRows = await db.select({
    weightGram: products.weightGram,
    quantity: cartItems.quantity,
  }).from(cartItems)
    .innerJoin(productVariants, and(eq(productVariants.id, cartItems.variantId), eq(productVariants.storeId, store.id), eq(productVariants.isActive, true)))
    .innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.storeId, store.id), eq(products.status, "active")))
    .where(eq(cartItems.cartId, cart.id));

  if (!cartRows.length) return NextResponse.json({ message: "Keranjang kosong." }, { status: 409 });

  const weight = Math.max(1, Math.ceil(cartRows.reduce(
    (sum, item) => sum + Number(item.weightGram || 1000) * Number(item.quantity), 0,
  )));
  if (!Number.isInteger(weight) || weight > 50000) {
    return NextResponse.json({ message: "Berat paket melebihi batas layanan pengiriman." }, { status: 422 });
  }

  try {
    const form = new URLSearchParams({
      origin, destination: String(destinationId), weight: String(weight),
      courier: ALLOWED_COURIERS.join(":"), price: "lowest",
    });
    const response = await fetch(`${BASE_URL}/calculate/domestic-cost`, {
      method: "POST",
      headers: { key: apiKey, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: form, cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json();
    if (!response.ok || payload?.meta?.status === "error") {
      return NextResponse.json({ message: payload?.meta?.message ?? "Ongkos kirim tidak tersedia untuk rute ini." }, { status: response.ok ? 422 : response.status });
    }
    const rates = Array.isArray(payload?.data) ? payload.data.map((item: {
      name?: string; code?: string; service?: string; description?: string; cost?: number; etd?: string;
    }) => ({
      courierName: item.name ?? "Kurir", courierCode: item.code ?? "", service: item.service ?? "Reguler",
      description: item.description ?? "", cost: Number(item.cost ?? 0), etd: item.etd ?? "",
    })).filter((item: { cost: number }) => Number.isFinite(item.cost) && item.cost >= 0) : [];
    return NextResponse.json({ data: rates, weightGram: weight });
  } catch {
    return NextResponse.json({ message: "Tidak dapat menghitung ongkos kirim saat ini." }, { status: 502 });
  }
}
