import { NextRequest, NextResponse } from "next/server";
import { AuthorizationError, requireStorePermission } from "@/lib/auth/authorization";
import { createStoreBackup, restoreStoreBackup } from "@/lib/backup/store-backup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { store } = await requireStorePermission("store.read");
    const backup = await createStoreBackup(store);
    const date = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(backup, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="costa-commerce-backup-${date}.json"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    const status = error instanceof AuthorizationError ? error.statusCode : 500;
    return NextResponse.json({ error: error instanceof AuthorizationError ? error.message : "Backup gagal dibuat. Silakan coba lagi." }, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ error: "Permintaan restore tidak valid." }, { status: 403 });
    }

    const { store } = await requireStorePermission("store.read");
    const form = await request.formData();
    const file = form.get("backupFile");
    const confirmation = form.get("confirmation");

    if (confirmation !== "RESTORE") {
      return NextResponse.json({ error: 'Ketik "RESTORE" untuk mengonfirmasi proses pemulihan.' }, { status: 400 });
    }
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Pilih file backup JSON terlebih dahulu." }, { status: 400 });
    }
    if (file.size > 30 * 1024 * 1024) {
      return NextResponse.json({ error: "Ukuran file backup maksimal 30 MB." }, { status: 413 });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(await file.text());
    } catch {
      return NextResponse.json({ error: "File bukan JSON yang valid." }, { status: 400 });
    }

    const result = await restoreStoreBackup(payload, store);
    return NextResponse.json({
      success: true,
      message: "Restore berhasil. Data toko sudah dipulihkan.",
      restoredRows: result.totalRows,
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    const message = error instanceof Error ? error.message : "Restore gagal. Tidak ada perubahan yang diterapkan.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
