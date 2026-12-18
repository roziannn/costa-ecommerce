import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { stores } from "@/db/schema";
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
    const body = await request.json() as { contentType?: string; size?: number };
    const contentType = String(body.contentType ?? "");
    const size = Number(body.size);
    const allowedTypes: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/avif": "avif",
    };
    if (!allowedTypes[contentType] || !Number.isInteger(size) || size < 1 || size > 5 * 1024 * 1024) {
      return NextResponse.json({ message: "Pilih gambar JPG, PNG, WebP, atau AVIF maksimal 5 MB." }, { status: 400 });
    }
    const key = `articles/${storeId}/${crypto.randomUUID()}.${allowedTypes[contentType]}`;
    const signed = await createTigrisUploadUrl(key, contentType);
    return NextResponse.json(signed);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to prepare article image upload.";
    return NextResponse.json({ message }, { status: 503 });
  }
}
