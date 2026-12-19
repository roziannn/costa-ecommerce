import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth/customer-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCustomerSession();
  return NextResponse.json({ user });
}
