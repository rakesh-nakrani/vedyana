import "server-only";
import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim();
}

/**
 * Fixed-window limiter stored in MySQL (works across restarts and multiple
 * processes). Returns true when the request is allowed.
 */
export async function rateLimit(bucket: string, max: number, windowSeconds: number) {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSeconds);
  await db
    .insert(rateLimits)
    .values({ bucket, windowStart, hits: 1 })
    .onDuplicateKeyUpdate({ set: { hits: sql`${rateLimits.hits} + 1` } });
  const rows = await db.execute(
    sql`SELECT hits FROM rate_limits WHERE bucket = ${bucket} AND window_start = ${windowStart}`,
  );
  const hits = Number((rows[0] as unknown as { hits: number }[])[0]?.hits ?? 0);
  // occasionally clean old windows
  if (Math.random() < 0.02) {
    await db.execute(sql`DELETE FROM rate_limits WHERE window_start < ${now - 86400}`);
  }
  return hits <= max;
}
