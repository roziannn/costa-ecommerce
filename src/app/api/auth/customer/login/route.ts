import { NextRequest, NextResponse } from "next/server";
import { loginCustomer } from "@/lib/auth/customer-session";
import { enforceRateLimits, getClientIp, RATE_LIMITS, rateLimitResponse } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { email?: unknown; password?: unknown; captchaToken?: unknown };
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (email.length > 255 || password.length > 128) {
      return NextResponse.json({ message: "Email atau password salah." }, { status: 401 });
    }
    if (!(await verifyTurnstileToken(body.captchaToken, "login"))) {
      return NextResponse.json({ message: "Verifikasi keamanan gagal. Silakan selesaikan CAPTCHA kembali." }, { status: 403 });
    }
    const limited = await enforceRateLimits([
      { policy: RATE_LIMITS.customerLoginIp, key: getClientIp(request) },
      { policy: RATE_LIMITS.customerLoginAccount, key: email || "missing-email" },
    ]);
    if (!limited.success) return rateLimitResponse(limited.retryAfter, limited.reason === "unavailable");
    const result = await loginCustomer(email, password);
    if (!result.ok) return NextResponse.json({ message: result.message }, { status: 401 });
    return NextResponse.json({ user: result.user });
  } catch (error) {
    console.error("[customer-login]", error);
    return NextResponse.json({ message: "Login belum dapat diproses. Coba lagi." }, { status: 500 });
  }
}
