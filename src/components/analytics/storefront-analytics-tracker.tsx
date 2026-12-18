"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function getOrCreate(key: string, storage: Storage) {
  let value = storage.getItem(key);
  if (!value) { value = crypto.randomUUID(); storage.setItem(key, value); }
  return value;
}

export default function StorefrontAnalyticsTracker() {
  const pathname = usePathname();
  const lastTrackedPage = useRef("");

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")
      || pathname.startsWith("/account") || pathname.startsWith("/checkout")
      || pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up")) return;

    const pageKey = pathname + window.location.search;
    if (lastTrackedPage.current === pageKey) return;
    lastTrackedPage.current = pageKey;

    try {
      const visitorId = getOrCreate("costa_analytics_visitor", window.localStorage);
      const lastActivity = Number(window.sessionStorage.getItem("costa_analytics_last_activity") ?? 0);
      let sessionId = window.sessionStorage.getItem("costa_analytics_session");
      if (!sessionId || Date.now() - lastActivity > 30 * 60 * 1000) {
        sessionId = crypto.randomUUID();
        window.sessionStorage.setItem("costa_analytics_session", sessionId);
      }
      window.sessionStorage.setItem("costa_analytics_last_activity", String(Date.now()));
      const params = new URLSearchParams(window.location.search);
      const payload = {
        visitorId, sessionId,
        pagePath: pathname + window.location.search,
        pageTitle: document.title,
        referrer: document.referrer || null,
        source: params.get("utm_source"),
        medium: params.get("utm_medium"),
        campaign: params.get("utm_campaign"),
      };
      void fetch("/api/analytics/track", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), keepalive: true,
      }).catch(() => {});
    } catch {}
  }, [pathname]);

  return null;
}
