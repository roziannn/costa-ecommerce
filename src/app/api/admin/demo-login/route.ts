import { NextResponse } from "next/server";

import { createDemoAdminSession } from "@/lib/auth/demo-session";

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!email || !password || email.length > 255 || password.length > 512) {
    return NextResponse.redirect(new URL("/admin-login?error=invalid", request.url), 303);
  }

  const authenticated = await createDemoAdminSession(email, password);
  if (!authenticated) {
    return NextResponse.redirect(new URL("/admin-login?error=credentials", request.url), 303);
  }

  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
