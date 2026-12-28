import { NextRequest, NextResponse } from "next/server";
import { registerCustomer } from "@/lib/auth/customer-session";
import { enforceRateLimits, getClientIp, RATE_LIMITS, rateLimitResponse } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { email?: unknown; password?: unknown; fullName?: unknown; captchaToken?: unknown };
    const email = String(body.email ?? "");
    const password = String(body.password ?? "");
    const fullName = String(body.fullName ?? "");
    if (email.length > 255 || password.length > 128 || fullName.length > 160) {
      return NextResponse.json({ message: "Data registrasi terlalu panjang." }, { status: 422 });
    }
    if (!(await verifyTurnstileToken(body.captchaToken, "register"))) {
      return NextResponse.json({ message: "Verifikasi keamanan gagal. Silakan selesaikan CAPTCHA kembali." }, { status: 403 });
    }
    const limited = await enforceRateLimits([
      { policy: RATE_LIMITS.customerRegisterIp, key: getClientIp(request) },
    ]);
    if (!limited.success) return rateLimitResponse(limited.retryAfter, limited.reason === "unavailable");
    const result = await registerCustomer({ email, password, fullName });
    if (!result.ok) return NextResponse.json({ message: result.message }, { status: 422 });
    return NextResponse.json({ message: "Akun berhasil dibuat. Silakan cek email untuk verifikasi sebelum masuk." }, { status: 201 });
  } catch (error) {
    console.error("[customer-register]", error);
    return NextResponse.json({ message: "Registrasi belum dapat diproses. Periksa konfigurasi email atau coba lagi." }, { status: 503 });
  }
}
