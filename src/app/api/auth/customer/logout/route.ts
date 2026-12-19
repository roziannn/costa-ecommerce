import { NextResponse } from "next/server";
import { logoutCustomer } from "@/lib/auth/customer-session";

export const runtime = "nodejs";

export async function POST() {
  await logoutCustomer();
  return NextResponse.json({ message: "Berhasil keluar." });
}
