import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { analyticsEvents, stores } from "@/db/schema";
import { DEFAULT_STORE_SLUG } from "@/lib/auth/authorization";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const visitorId = String(body.visitorId ?? "");
    const sessionId = String(body.sessionId ?? "");
    const pagePath = String(body.pagePath ?? "");
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(visitorId) || !/^[a-zA-Z0-9_-]{8,64}$/.test(sessionId)
      || !pagePath.startsWith("/") || pagePath.length > 1500 || pagePath.startsWith("/admin") || pagePath.startsWith("/api")) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const [store] = await db.select({ id: stores.id }).from(stores)
      .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active"))).limit(1);
    if (!store) return NextResponse.json({ ok: false }, { status: 503 });

    const userAgent = request.headers.get("user-agent") ?? "";
    const lowerAgent = userAgent.toLowerCase();
    const deviceType = /ipad|tablet/.test(lowerAgent) ? "tablet" : /mobile|android|iphone/.test(lowerAgent) ? "mobile" : "desktop";
    const browser = /edg\//.test(lowerAgent) ? "Edge" : /firefox\//.test(lowerAgent) ? "Firefox" : /opr\//.test(lowerAgent) ? "Opera" : /chrome\//.test(lowerAgent) ? "Chrome" : /safari\//.test(lowerAgent) ? "Safari" : "Other";
    const operatingSystem = /windows/.test(lowerAgent) ? "Windows" : /mac os|macintosh/.test(lowerAgent) ? "macOS" : /android/.test(lowerAgent) ? "Android" : /iphone|ipad|ios/.test(lowerAgent) ? "iOS" : /linux/.test(lowerAgent) ? "Linux" : "Other";
    const referrer = typeof body.referrer === "string" ? body.referrer.slice(0, 1500) : null;
    let referrerHost = "";
    try { if (referrer) referrerHost = new URL(referrer).hostname.replace(/^www\./, ""); } catch {}
    const source = typeof body.source === "string" && body.source ? body.source.slice(0, 160) : referrerHost || "direct";
    await db.insert(analyticsEvents).values({
      storeId: store.id, visitorId, sessionId, eventName: "page_view",
      pagePath: pagePath.slice(0, 1500),
      pageTitle: typeof body.pageTitle === "string" ? body.pageTitle.slice(0, 300) : null,
      referrer, source,
      medium: typeof body.medium === "string" ? body.medium.slice(0, 120) : (referrerHost ? "referral" : "none"),
      campaign: typeof body.campaign === "string" ? body.campaign.slice(0, 180) : null,
      deviceType, browser, operatingSystem,
      country: request.headers.get("x-vercel-ip-country")?.slice(0, 2) ?? null,
      region: request.headers.get("x-vercel-ip-country-region")?.slice(0, 120) ?? null,
      metadata: {},
    });
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
