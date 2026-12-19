import { NextRequest, NextResponse } from "next/server";
import { loginCustomer } from "@/lib/auth/customer-session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { email?: unknown; password?: unknown };
    const email = String(body.email ?? "");
    const password = String(body.password ?? "");
    if (email.length > 255 || password.length > 128) {
      return NextResponse.json({ message: "Email atau password salah." }, { status: 401 });
    }
    const result = await loginCustomer(email, password);
    if (!result.ok) return NextResponse.json({ message: result.message }, { status: 401 });
    return NextResponse.json({ user: result.user });
  } catch (error) {
    console.error("[customer-login]", error);
    return NextResponse.json({ message: "Login belum dapat diproses. Coba lagi." }, { status: 500 });
  }
}
