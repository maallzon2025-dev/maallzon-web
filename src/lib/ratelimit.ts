import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** The caller's IP as the hosting proxy reports it (best effort). */
export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
}

/** True while `key` has `limit` or more failures inside its window. */
export async function isLimited(key: string, limit: number) {
  const row = await db.rateLimit.findUnique({ where: { key } });
  return !!row && row.resetAt > new Date() && row.count >= limit;
}

/** Counts one failure for `key`; the window starts at the first failure. Atomic across instances. */
export async function recordFailure(key: string, windowMs: number) {
  const resetAt = new Date(Date.now() + windowMs);
  await db.$executeRaw`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" < NOW() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < NOW() THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END`;
  // tidy up old counters now and then
  if (Math.random() < 0.02) await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 86_400_000) } } });
}

export async function clearLimit(key: string) {
  await db.rateLimit.deleteMany({ where: { key } });
}
