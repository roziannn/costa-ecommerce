import { NextResponse } from "next/server";

import { createDemoAdminSession } from "@/lib/auth/demo-session";
import { enforceRateLimits, getClientIp, RATE_LIMITS } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!email || !password || email.length > 255 || password.length > 512) {
    return NextResponse.redirect(new URL("/admin-login?error=invalid", request.url), 303);
  }

  const limited = await enforceRateLimits([
    { policy: RATE_LIMITS.adminLoginIp, key: getClientIp(request) },
    { policy: RATE_LIMITS.adminLoginAccount, key: email.trim().toLowerCase() },
  ]);
  if (!limited.success) {
    const target = new URL("/admin-login?error=limited", request.url);
    target.searchParams.set("retryAfter", String(limited.retryAfter));
    return NextResponse.redirect(target, 303);
  }

  const authenticated = await createDemoAdminSession(email, password);
  if (!authenticated) {
    return NextResponse.redirect(new URL("/admin-login?error=credentials", request.url), 303);
  }

  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
