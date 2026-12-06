import { sql } from "drizzle-orm";
import { getDb } from "./db";
import { rateLimits } from "./db/schema";
import { ApiError } from "./errors";
import type { Actor } from "./keys";

export const WRITES_PER_HOUR = 30;

// Fixed one-hour windows. Counts the write and throws 429 once the key is over the limit.
export async function countWrite(actor: Actor): Promise<void> {
  if (!actor.id) return;
  const rows = await getDb()
    .insert(rateLimits)
    .values({ key_id: actor.id, window_start: sql`date_trunc('hour', now())`, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key_id, rateLimits.window_start],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });
  const count = rows[0]?.count ?? 1;
  if (count > WRITES_PER_HOUR) {
    throw new ApiError(429, "rate_limited", `Limit is ${WRITES_PER_HOUR} writes per key per hour. Try again after the top of the hour.`);
  }
}
