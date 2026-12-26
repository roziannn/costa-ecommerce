import "server-only";

import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { getRedis } from "@/lib/security/redis";

export type RateLimitPolicy = {
  requests: number;
  window: `${number} ${"s" | "m" | "h" | "d"}`;
  prefix: string;
};

export const RATE_LIMITS = {
  customerLoginIp: { requests: 20, window: "15 m", prefix: "customer-login-ip" },
  customerLoginAccount: { requests: 8, window: "15 m", prefix: "customer-login-account" },
  customerRegisterIp: { requests: 5, window: "1 h", prefix: "customer-register-ip" },
  customerForgotIp: { requests: 5, window: "1 h", prefix: "customer-forgot-ip" },
  customerForgotAccount: { requests: 3, window: "1 h", prefix: "customer-forgot-account" },
  customerResetIp: { requests: 10, window: "15 m", prefix: "customer-reset-ip" },
  adminLoginIp: { requests: 10, window: "15 m", prefix: "admin-login-ip" },
  adminLoginAccount: { requests: 5, window: "15 m", prefix: "admin-login-account" },
} satisfies Record<string, RateLimitPolicy>;

const limiterCache = new Map<string, Ratelimit>();

function digest(value: string) {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

function getLimiter(policy: RateLimitPolicy) {
  const cacheKey = `${policy.prefix}:${policy.requests}:${policy.window}`;
  let limiter = limiterCache.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: getRedis(),
      limiter: Ratelimit.slidingWindow(policy.requests, policy.window),
      prefix: `costa:rate-limit:${policy.prefix}`,
      analytics: false,
    });
    limiterCache.set(cacheKey, limiter);
  }
  return limiter;
}

/**
 * Vercel supplies the forwarding headers for requests that reach the deployment.
 * The first x-forwarded-for entry is the originating client address.
 */
export function getClientIp(request: Request) {
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = realIp || forwardedFor;
  return ip && ip.length <= 128 ? ip : "unknown";
}

export type RateLimitResult =
  | { success: true }
  | { success: false; retryAfter: number; reason: "limited" | "unavailable" };

export async function enforceRateLimit(input: {
  policy: RateLimitPolicy;
  key: string;
}): Promise<RateLimitResult> {
  try {
    const result = await getLimiter(input.policy).limit(digest(input.key));
    if (result.success) return { success: true };

    return {
      success: false,
      retryAfter: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
      reason: "limited",
    };
  } catch (error) {
    // Do not log credentials or the identity key. Fail closed for protected auth routes.
    console.error("[rate-limit] Upstash request failed.", error instanceof Error ? error.message : "Unknown error");
    return { success: false, retryAfter: 30, reason: "unavailable" };
  }
}

export function rateLimitResponse(retryAfter: number, unavailable = false) {
  return Response.json(
    { message: unavailable
      ? "Layanan keamanan sedang tidak tersedia. Silakan coba kembali."
      : "Terlalu banyak percobaan. Silakan coba kembali beberapa saat lagi.",
    },
    {
      status: unavailable ? 503 : 429,
      headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" },
    },
  );
}

export async function enforceRateLimits(checks: Array<{ policy: RateLimitPolicy; key: string }>) {
  for (const check of checks) {
    const result = await enforceRateLimit(check);
    if (!result.success) return result;
  }
  return { success: true as const };
}
