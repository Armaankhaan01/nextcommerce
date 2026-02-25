import { LRUCache } from "lru-cache";
import { NextRequest } from "next/server";

type RateLimitOptions = {
  uniqueTokenPerInterval?: number;
  interval?: number;
  limit?: number;
};

export function rateLimit(options: RateLimitOptions = {}) {
  const tokenCache = new LRUCache<string, number[]>({
    max: options.uniqueTokenPerInterval ?? 500,
    ttl: options.interval ?? 60_000,
  });

  return {
    check(request: NextRequest, limit?: number): { success: boolean; remaining: number } {
      const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0] ??
        request.headers.get("x-real-ip") ??
        "anonymous";

      const maxRequests = limit ?? options.limit ?? 10;
      const now = Date.now();
      const windowStart = now - (options.interval ?? 60_000);

      const timestamps = (tokenCache.get(ip) ?? []).filter((t) => t > windowStart);
      timestamps.push(now);
      tokenCache.set(ip, timestamps);

      const remaining = Math.max(0, maxRequests - timestamps.length);
      return { success: timestamps.length <= maxRequests, remaining };
    },
  };
}

export const aiRateLimiter = rateLimit({
  interval: 60_000,
  limit: Number(process.env.AI_RATE_LIMIT_PER_MINUTE ?? 10),
  uniqueTokenPerInterval: 500,
});
