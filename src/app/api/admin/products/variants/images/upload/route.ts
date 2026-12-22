import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/client";
import { productImages, productVariants, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { deleteTigrisObject, getTigrisPublicUrl, uploadTigrisObject } from "@/lib/storage/tigris";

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
  let uploadedKey: string | null = null;
  try {
    const storeId = await authorizedStoreId();
    if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    const form = await request.formData();
    const productId = String(form.get("productId") ?? "");
    const variantId = String(form.get("variantId") ?? "");
    const file = form.get("file");
    const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !/^[0-9a-f-]{36}$/i.test(variantId)
      || !(file instanceof File) || !allowed.has(file.type) || file.size < 1 || file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ message: "File atau variasi tidak valid. Gunakan JPG, PNG, WebP, atau AVIF maksimal 2 MB." }, { status: 400 });
    }
    const [variant] = await db.select({ id: productVariants.id }).from(productVariants)
      .innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.storeId, storeId)))
      .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId), eq(productVariants.storeId, storeId))).limit(1);
    if (!variant) return NextResponse.json({ message: "Variasi tidak ditemukan." }, { status: 404 });

    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" } as const)[file.type];
    uploadedKey = `products/${productId}/variants/${variantId}/gallery/${crypto.randomUUID()}.${extension}`;
    const imageUrl = await uploadTigrisObject(uploadedKey, file.type, new Uint8Array(await file.arrayBuffer()));
    const [last] = await db.select({ sortOrder: productImages.sortOrder }).from(productImages)
      .where(and(eq(productImages.storeId, storeId), eq(productImages.productId, productId), eq(productImages.variantId, variantId)))
      .orderBy(asc(productImages.sortOrder)).limit(1);
    const [saved] = await db.insert(productImages).values({
      storeId, productId, variantId, url: imageUrl,
      altText: file.name.replace(/\.[^.]+$/, "").trim().slice(0, 255) || null,
      sortOrder: String(Number(last?.sortOrder ?? -1) + 1),
    }).returning({
      id: productImages.id, url: productImages.url, altText: productImages.altText, sortOrder: productImages.sortOrder,
    });
    return NextResponse.json({ image: saved });
  } catch (error) {
    if (uploadedKey) {
      try { await deleteTigrisObject(uploadedKey); } catch { /* best-effort cleanup */ }
    }
    return NextResponse.json({ message: error instanceof Error ? error.message : "Upload gambar gagal." }, { status: 500 });
  }
}
