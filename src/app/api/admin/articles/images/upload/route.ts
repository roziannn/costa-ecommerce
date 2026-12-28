import { NextRequest, NextResponse } from "next/server";
import { requireAnyStorePermission } from "@/lib/auth/authorization";
import { uploadTigrisObject } from "@/lib/storage/tigris";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_MULTIPART_OVERHEAD = 128 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

async function authorizedStoreId() {
  try {
    return (await requireAnyStorePermission(["articles.create", "articles.update"])).store.id;
  } catch {
    return null;
  }
}

function matchesImageSignature(bytes: Uint8Array, contentType: string) {
  if (contentType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === "image/png") {
    return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  }
  if (contentType === "image/webp") {
    return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  if (contentType === "image/avif") {
    if (bytes.length < 12 || String.fromCharCode(...bytes.slice(4, 8)) !== "ftyp") return false;
    const brands = String.fromCharCode(...bytes.slice(8, Math.min(bytes.length, 64)));
    return brands.includes("avif") || brands.includes("avis");
  }
  return false;
}

async function readLimitedBody(request: NextRequest, limit: number) {
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new Error("REQUEST_TOO_LARGE");
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function POST(request: NextRequest) {
  try {
    const storeId = await authorizedStoreId();
    if (!storeId) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });

    const multipartType = request.headers.get("content-type") ?? "";
    if (!multipartType.toLowerCase().startsWith("multipart/form-data;")) {
      return NextResponse.json({ message: "Kirim file gambar melalui multipart/form-data." }, { status: 415 });
    }

    let body: Uint8Array;
    try {
      body = await readLimitedBody(request, MAX_FILE_SIZE + MAX_MULTIPART_OVERHEAD);
    } catch (error) {
      if (error instanceof Error && error.message === "REQUEST_TOO_LARGE") {
        return NextResponse.json({ message: "Ukuran gambar maksimal 5 MB." }, { status: 413 });
      }
      throw error;
    }

    const formRequest = new Request(request.url, {
      method: "POST",
      headers: { "content-type": multipartType },
      body,
    });
    const form = await formRequest.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ message: "File gambar tidak ditemukan." }, { status: 400 });
    }
    if (file.size < 1 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ message: "Ukuran gambar maksimal 5 MB." }, { status: 413 });
    }

    const mime = file.type.toLowerCase();
    if (!ALLOWED_TYPES.has(mime)) {
      return NextResponse.json({ message: "Format gambar harus JPG, PNG, WebP, atau AVIF." }, { status: 415 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!matchesImageSignature(bytes, mime)) {
      return NextResponse.json({ message: "Isi file tidak sesuai dengan format gambar yang dipilih." }, { status: 415 });
    }

    const extension = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
    const key = "articles/" + storeId + "/" + crypto.randomUUID() + "." + extension;
    const publicUrl = await uploadTigrisObject(key, mime, bytes);
    return NextResponse.json({ publicUrl, key, contentType: mime });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to upload article image.";
    return NextResponse.json({ message }, { status: 503 });
  }
}
