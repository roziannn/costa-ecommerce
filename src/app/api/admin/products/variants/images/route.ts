import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/client";
import { productImages, productVariants, products, stores } from "@/db/schema";
import { requireStorePermission } from "@/lib/auth/authorization";
import { getDemoAdminSession } from "@/lib/auth/demo-session";
import { deleteTigrisObject, getTigrisPublicUrl } from "@/lib/storage/tigris";

export const runtime = "nodejs";
async function authorizedStoreId() {
  const { userId } = await auth();
  if (userId) return (await requireStorePermission("products.manage")).store.id;
  const session = await getDemoAdminSession();
  if (!session) return null;
  const [store] = await db.select({ id: stores.id }).from(stores).where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  return store?.id ?? null;
}
async function ownsVariant(storeId: string, productId: string, variantId: string) {
  const [row] = await db.select({ id: productVariants.id }).from(productVariants)
    .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId), eq(productVariants.storeId, storeId))).limit(1);
  return Boolean(row);
}
export async function GET(request: NextRequest) {
  const storeId = await authorizedStoreId();
  if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  const productId = request.nextUrl.searchParams.get("productId") ?? "";
  const variantId = request.nextUrl.searchParams.get("variantId") ?? "";
  if (!await ownsVariant(storeId, productId, variantId)) return NextResponse.json({ message: "Variasi tidak ditemukan." }, { status: 404 });
  const images = await db.select({ id: productImages.id, url: productImages.url, altText: productImages.altText, sortOrder: productImages.sortOrder })
    .from(productImages).where(and(eq(productImages.storeId, storeId), eq(productImages.productId, productId), eq(productImages.variantId, variantId)))
    .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt));
  return NextResponse.json({ images });
}
export async function POST(request: NextRequest) {
  try {
    const storeId = await authorizedStoreId();
    if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    const body = await request.json() as { productId?: string; variantId?: string; key?: string; altText?: string };
    const productId = String(body.productId ?? ""), variantId = String(body.variantId ?? ""), key = String(body.key ?? "");
    const prefix = `products/${productId}/variants/${variantId}/gallery/`;
    if (!/^[0-9a-f-]{36}$/i.test(productId) || !/^[0-9a-f-]{36}$/i.test(variantId) || !key.startsWith(prefix) || key.includes(".."))
      return NextResponse.json({ message: "Metadata gambar tidak valid." }, { status: 400 });
    if (!await ownsVariant(storeId, productId, variantId)) return NextResponse.json({ message: "Variasi tidak ditemukan." }, { status: 404 });
    const [last] = await db.select({ sortOrder: productImages.sortOrder }).from(productImages)
      .where(and(eq(productImages.storeId, storeId), eq(productImages.productId, productId), eq(productImages.variantId, variantId)))
      .orderBy(desc(productImages.sortOrder)).limit(1);
    const [image] = await db.insert(productImages).values({
      storeId, productId, variantId, url: getTigrisPublicUrl(key),
      altText: String(body.altText ?? "").trim().slice(0,255) || null,
      sortOrder: String(Number(last?.sortOrder ?? -1) + 1),
    }).returning({ id: productImages.id, url: productImages.url, altText: productImages.altText, sortOrder: productImages.sortOrder });
    return NextResponse.json({ image });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Gagal menyimpan gambar." }, { status: 500 });
  }
}
export async function DELETE(request: NextRequest) {
  try {
    const storeId = await authorizedStoreId();
    if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    const body = await request.json() as { productId?: string; variantId?: string; imageId?: string; key?: string };
    const productId = String(body.productId ?? ""), variantId = String(body.variantId ?? ""), imageId = String(body.imageId ?? ""), key = String(body.key ?? "");
    if (!await ownsVariant(storeId, productId, variantId) || !/^[0-9a-f-]{36}$/i.test(imageId) || !key.startsWith(`products/${productId}/variants/${variantId}/gallery/`) || key.includes(".."))
      return NextResponse.json({ message: "Data gambar tidak valid." }, { status: 400 });
    const [image] = await db.select({ id: productImages.id, url: productImages.url }).from(productImages)
      .where(and(eq(productImages.id, imageId), eq(productImages.productId, productId), eq(productImages.variantId, variantId), eq(productImages.storeId, storeId))).limit(1);
    if (!image || image.url !== getTigrisPublicUrl(key)) return NextResponse.json({ message: "Gambar tidak ditemukan." }, { status: 404 });
    await deleteTigrisObject(key);
    await db.delete(productImages).where(eq(productImages.id, imageId));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Gagal menghapus gambar." }, { status: 500 });
  }
}
