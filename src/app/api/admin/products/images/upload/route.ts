import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { productImages, products, stores } from "@/db/schema";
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
  let uploadedKey = "";
  try {
    const storeId = await authorizedStoreId();
    if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });

    const formData = await request.formData();
    const productId = String(formData.get("productId") ?? "");
    const kind = formData.get("kind") === "thumbnail" ? "thumbnail" : "gallery";
    const file = formData.get("file");
    if (!(file instanceof File)) return NextResponse.json({ message: "File gambar tidak ditemukan." }, { status: 400 });

    const allowedTypes: Record<string, string> = {
      "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif",
    };
    const contentType = file.type === "image/jpg" ? "image/jpeg" : file.type;
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !allowedTypes[contentType]
      || file.size < 1 || file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ message: "File tidak valid. Gunakan JPG, PNG, WebP, atau AVIF maksimal 2 MB." }, { status: 400 });
    }

    const [product] = await db.select({ id: products.id }).from(products)
      .where(and(eq(products.id, productId), eq(products.storeId, storeId))).limit(1);
    if (!product) return NextResponse.json({ message: "Produk tidak ditemukan." }, { status: 404 });

    uploadedKey = `products/${productId}/${kind}/${crypto.randomUUID()}.${allowedTypes[contentType]}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const imageUrl = await uploadTigrisObject(uploadedKey, contentType, bytes);

    if (kind === "thumbnail") {
      const oldThumbnails = await db.select({ id: productImages.id }).from(productImages)
        .where(and(eq(productImages.productId, productId), eq(productImages.storeId, storeId), eq(productImages.sortOrder, "-1")));
      await db.delete(productImages).where(and(eq(productImages.productId, productId), eq(productImages.storeId, storeId), eq(productImages.sortOrder, "-1")));
      for (const old of oldThumbnails) {
        // Existing thumbnail objects are left untouched to avoid deleting a shared or externally managed object.
        void old;
      }
    }

    const [last] = await db.select({ sortOrder: productImages.sortOrder }).from(productImages)
      .where(and(eq(productImages.productId, productId), eq(productImages.storeId, storeId)))
      .orderBy(desc(productImages.sortOrder)).limit(1);
    const sortOrder = kind === "thumbnail" ? "-1" : String(Math.max(0, Number(last?.sortOrder ?? -1) + 1));
    const [saved] = await db.insert(productImages).values({
      storeId, productId, url: imageUrl,
      altText: file.name.replace(/\\.[^.]+$/, "").trim().slice(0, 255) || null,
      sortOrder,
    }).returning({ id: productImages.id, url: productImages.url, altText: productImages.altText, sortOrder: productImages.sortOrder });

    return NextResponse.json({ image: saved, key: uploadedKey });
  } catch (error) {
    if (uploadedKey) {
      try { await deleteTigrisObject(uploadedKey); } catch { /* Keep the original error. */ }
    }
    const message = error instanceof Error ? error.message : "Unable to upload image.";
    return NextResponse.json({ message }, { status: 503 });
  }
}
