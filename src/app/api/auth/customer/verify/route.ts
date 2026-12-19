import { NextRequest, NextResponse } from "next/server";
import { verifyCustomerEmail } from "@/lib/auth/customer-session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  try {
    const verified = await verifyCustomerEmail(token);
    return NextResponse.redirect(new URL(verified ? "/sign-in?verified=1" : "/sign-in?verified=0", request.url));
  } catch (error) {
    console.error("[customer-email-verify]", error);
    return NextResponse.redirect(new URL("/sign-in?verified=0", request.url));
  }
}
