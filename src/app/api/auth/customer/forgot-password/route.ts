import { NextRequest, NextResponse } from "next/server";
import { requestCustomerPasswordReset } from "@/lib/auth/customer-session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { email?: unknown };
    const email = String(body.email ?? "");
    if (email.length > 255) return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 422 });
    await requestCustomerPasswordReset(email);
    return NextResponse.json({ message: "Jika email terdaftar, tautan reset password akan dikirim." });
  } catch (error) {
    console.error("[customer-forgot-password]", error);
    return NextResponse.json({ message: "Permintaan reset password belum dapat diproses. Coba lagi." }, { status: 503 });
  }
}
