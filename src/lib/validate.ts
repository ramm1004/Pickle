/** Tiny dependency-free validators for API payloads. */
export const isStr = (v: unknown, min = 1, max = 500): v is string => typeof v === "string" && v.trim().length >= min && v.length <= max;
export const isEmail = (v: unknown): v is string => isStr(v, 3, 200) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Naive in-memory sliding-window rate limiter (per IP). Use Redis/Upstash in production. */
const hits = new Map<string, number[]>();
export function rateLimit(key: string, limit = 10, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length <= limit;
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
