import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { products, stores } from "@/db/schema";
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
    const body = await request.json() as {
      productId?: string; fileName?: string; contentType?: string; size?: number; kind?: string;
    };
    const productId = String(body.productId ?? "");
    const contentType = String(body.contentType ?? "");
    const size = Number(body.size);
    const kind = body.kind === "thumbnail" ? "thumbnail" : "gallery";
    const extension = String(body.fileName ?? "").split(".").pop()?.toLowerCase() ?? "";
    const allowedTypes: Record<string, string> = {
      "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif",
    };
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !allowedTypes[contentType]
      || !Number.isInteger(size) || size < 1 || size > 8 * 1024 * 1024) {
      return NextResponse.json({ message: "File tidak valid. Gunakan JPG, PNG, WebP, atau AVIF maksimal 8 MB." }, { status: 400 });
    }
    const [product] = await db.select({ id: products.id }).from(products)
      .where(and(eq(products.id, productId), eq(products.storeId, storeId))).limit(1);
    if (!product) return NextResponse.json({ message: "Produk tidak ditemukan." }, { status: 404 });
    const safeName = `${crypto.randomUUID()}.${allowedTypes[contentType] || extension}`;
    const key = `products/${productId}/${kind}/${safeName}`;
    const signed = createTigrisUploadUrl(key, contentType);
    return NextResponse.json({ ...signed, key, contentType });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to prepare image upload.";
    return NextResponse.json({ message }, { status: 503 });
  }
}
