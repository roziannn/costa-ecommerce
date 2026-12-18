import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { productImages, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { deleteTigrisObject, getTigrisPublicUrl } from "@/lib/storage/tigris";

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
    const body = await request.json() as { productId?: string; key?: string; altText?: string; kind?: string };
    const productId = String(body.productId ?? "");
    const key = String(body.key ?? "");
    const kind = body.kind === "thumbnail" ? "thumbnail" : "gallery";
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !key.startsWith(`products/${productId}/${kind}/`)
      || key.includes("..")) return NextResponse.json({ message: "Image metadata tidak valid." }, { status: 400 });
    const [product] = await db.select({ id: products.id }).from(products)
      .where(and(eq(products.id, productId), eq(products.storeId, storeId))).limit(1);
    if (!product) return NextResponse.json({ message: "Produk tidak ditemukan." }, { status: 404 });

    if (kind === "thumbnail") {
      await db.delete(productImages).where(and(eq(productImages.productId, productId), eq(productImages.storeId, storeId), eq(productImages.sortOrder, "-1")));
    }
    const [last] = await db.select({ sortOrder: productImages.sortOrder }).from(productImages)
      .where(and(eq(productImages.productId, productId), eq(productImages.storeId, storeId)))
      .orderBy(desc(productImages.sortOrder)).limit(1);
    const sortOrder = kind === "thumbnail" ? "-1" : String(Math.max(0, Number(last?.sortOrder ?? -1) + 1));
    const [saved] = await db.insert(productImages).values({
      storeId, productId, url: getTigrisPublicUrl(key),
      altText: String(body.altText ?? "").trim().slice(0, 255) || null,
      sortOrder, 
    }).returning({ id: productImages.id, url: productImages.url, altText: productImages.altText, sortOrder: productImages.sortOrder });
    return NextResponse.json({ image: saved, key });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save image.";
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const storeId = await authorizedStoreId();
    if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    const body = await request.json() as { productId?: string; imageIds?: string[]; thumbnailId?: string | null };
    const productId = String(body.productId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !Array.isArray(body.imageIds)
      || body.imageIds.some((id) => typeof id !== "string")) {
      return NextResponse.json({ message: "Urutan gambar tidak valid." }, { status: 400 });
    }
    const rows = await db.select({ id: productImages.id }).from(productImages)
      .where(and(eq(productImages.productId, productId), eq(productImages.storeId, storeId)));
    const validIds = new Set(rows.map((row) => row.id));
    if (body.imageIds.some((id) => !validIds.has(id)) || (body.thumbnailId && !validIds.has(body.thumbnailId))) {
      return NextResponse.json({ message: "Gambar tidak cocok dengan produk." }, { status: 400 });
    }
    const orderedIds = [...body.imageIds, ...rows.map((row) => row.id).filter((id) => id !== body.thumbnailId && !body.imageIds!.includes(id))];
    await db.transaction(async (tx) => {
      for (const [index, id] of orderedIds.entries()) {
        await tx.update(productImages).set({ sortOrder: String(index), updatedAt: new Date() })
          .where(and(eq(productImages.id, id), eq(productImages.productId, productId), eq(productImages.storeId, storeId)));
      }
      if (body.thumbnailId) {
        await tx.update(productImages).set({ sortOrder: "-1", updatedAt: new Date() })
          .where(and(eq(productImages.id, body.thumbnailId), eq(productImages.productId, productId), eq(productImages.storeId, storeId)));
      }
    });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ message: "Gagal memperbarui urutan gambar." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const storeId = await authorizedStoreId();
    if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    const body = await request.json() as { productId?: string; imageId?: string; key?: string };
    const productId = String(body.productId ?? "");
    const imageId = String(body.imageId ?? "");
    const key = String(body.key ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !/^[0-9a-f-]{36}$/i.test(imageId)
      || !key.startsWith(`products/${productId}/`) || key.includes("..")) {
      return NextResponse.json({ message: "Data gambar tidak valid." }, { status: 400 });
    }
    const [image] = await db.select({ id: productImages.id, url: productImages.url }).from(productImages)
      .where(and(eq(productImages.id, imageId), eq(productImages.productId, productId), eq(productImages.storeId, storeId))).limit(1);
    if (!image) return NextResponse.json({ message: "Gambar tidak ditemukan." }, { status: 404 });
    if (image.url !== getTigrisPublicUrl(key)) return NextResponse.json({ message: "Object key tidak sesuai dengan gambar." }, { status: 400 });
    await deleteTigrisObject(key);
    await db.delete(productImages).where(eq(productImages.id, imageId));
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menghapus gambar.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
