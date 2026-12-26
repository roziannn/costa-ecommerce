import "server-only";

import { Redis } from "@upstash/redis";

let redisInstance: Redis | null = null;

/**
 * Uses the prefixed variables created by the Vercel Marketplace integration.
 * Never expose these values to client components.
 */
export function getRedis() {
  const url = process.env.COSTA_REDIS_KV_REST_API_URL?.trim();
  const token = process.env.COSTA_REDIS_KV_REST_API_TOKEN?.trim();

  if (!url || !token) {
    throw new Error("Upstash Redis environment variables are not configured.");
  }

  if (!redisInstance) {
    redisInstance = new Redis({ url, token });
  }

  return redisInstance;
}
