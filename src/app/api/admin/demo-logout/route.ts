import { NextResponse } from "next/server";

import { destroyDemoAdminSession } from "@/lib/auth/demo-session";

export async function POST(request: Request) {
  await destroyDemoAdminSession();
  return NextResponse.redirect(new URL("/admin/login?loggedOut=1", request.url), 303);
}
