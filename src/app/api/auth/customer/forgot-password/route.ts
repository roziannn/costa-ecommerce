import { NextRequest, NextResponse } from "next/server";
import { requestCustomerPasswordReset } from "@/lib/auth/customer-session";
import { enforceRateLimits, getClientIp, RATE_LIMITS, rateLimitResponse } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { email?: unknown; captchaToken?: unknown };
    const email = String(body.email ?? "");
    if (email.length > 255) return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 422 });
    if (!(await verifyTurnstileToken(body.captchaToken, "forgot_password"))) {
      return NextResponse.json({ message: "Verifikasi keamanan gagal. Silakan selesaikan CAPTCHA kembali." }, { status: 403 });
    }
    const limited = await enforceRateLimits([
      { policy: RATE_LIMITS.customerForgotIp, key: getClientIp(request) },
      { policy: RATE_LIMITS.customerForgotAccount, key: email || "missing-email" },
    ]);
    if (!limited.success) return rateLimitResponse(limited.retryAfter, limited.reason === "unavailable");
    await requestCustomerPasswordReset(email);
    return NextResponse.json({ message: "Jika email terdaftar, tautan reset password akan dikirim." });
  } catch (error) {
    console.error("[customer-forgot-password]", error);
    return NextResponse.json({ message: "Permintaan reset password belum dapat diproses. Coba lagi." }, { status: 503 });
  }
}
