import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/client";
import { productVariants, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { createTigrisUploadUrl } from "@/lib/storage/tigris";

export const runtime = "nodejs";

async function authorizedStoreId() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.manage")).store.id;
  const session = await getDemoAdminSession();
  if (!session) return null;
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  return store?.id ?? null;
}

export async function POST(request: NextRequest) {
  try {
    const storeId = await authorizedStoreId();
    if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    const body = await request.json() as { productId?: string; variantId?: string; contentType?: string; size?: number };
    const productId = String(body.productId ?? "");
    const variantId = String(body.variantId ?? "");
    const contentType = String(body.contentType ?? "");
    const size = Number(body.size);
    const types: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !/^[0-9a-f-]{36}$/i.test(variantId)
      || !types[contentType] || !Number.isInteger(size) || size < 1 || size > 2 * 1024 * 1024) {
      return NextResponse.json({ message: "File atau variasi tidak valid. Maksimal 2 MB." }, { status: 400 });
    }
    const [variant] = await db.select({ id: productVariants.id }).from(productVariants)
      .innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.storeId, storeId)))
      .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId), eq(productVariants.storeId, storeId))).limit(1);
    if (!variant) return NextResponse.json({ message: "Variasi tidak ditemukan." }, { status: 404 });
    const key = `products/${productId}/variants/${variantId}/gallery/${crypto.randomUUID()}.${types[contentType]}`;
    const signed = await createTigrisUploadUrl(key, contentType);
    return NextResponse.json({ ...signed, key, contentType });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Upload tidak dapat disiapkan." }, { status: 503 });
  }
}
