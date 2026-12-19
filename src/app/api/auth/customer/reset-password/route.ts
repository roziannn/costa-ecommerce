import { NextRequest, NextResponse } from "next/server";
import { resetCustomerPassword } from "@/lib/auth/customer-session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { token?: unknown; password?: unknown };
    const token = String(body.token ?? "");
    const password = String(body.password ?? "");
    const updated = await resetCustomerPassword(token, password);
    if (!updated) return NextResponse.json({ message: "Tautan tidak valid atau sudah kedaluwarsa. Password minimal 10 karakter." }, { status: 422 });
    return NextResponse.json({ message: "Password berhasil diperbarui. Silakan masuk kembali." });
  } catch (error) {
    console.error("[customer-reset-password]", error);
    return NextResponse.json({ message: "Password belum dapat diperbarui. Coba lagi." }, { status: 500 });
  }
}
