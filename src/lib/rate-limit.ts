import "server-only";
import * as Sentry from "@sentry/nextjs";
import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { rateLimitCounters } from "@/db/schema";
import {
  decideRateLimit,
  rateLimitMessage,
  type RateLimitAction,
  type RateLimitHit,
} from "@/lib/rate-limit-domain";

/** One atomic upsert, so parallel requests cannot both slip under the limit. */
const hitDatabase: RateLimitHit = async (key, windowSeconds) => {
  const expired = sql`${rateLimitCounters.windowStartedAt} <= now() - make_interval(secs => ${windowSeconds})`;
  const [row] = await db
    .insert(rateLimitCounters)
    .values({ key, count: 1 })
    .onConflictDoUpdate({
      target: rateLimitCounters.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimitCounters.count} + 1 end`,
        windowStartedAt: sql`case when ${expired} then now() else ${rateLimitCounters.windowStartedAt} end`,
      },
    })
    .returning({
      count: rateLimitCounters.count,
      retryAfterSeconds: sql<number>`extract(epoch from (${rateLimitCounters.windowStartedAt} + make_interval(secs => ${windowSeconds}) - now()))`.mapWith(Number),
    });
  return row;
};

/** Returns a 429 response when the user is over the limit, otherwise null. */
export async function rateLimited(action: RateLimitAction, userId: string) {
  const decision = await decideRateLimit(action, userId, hitDatabase, (error) => {
    Sentry.captureException(error, { tags: { area: "rate-limit", action } });
  });
  if (decision.allowed) return null;

  return NextResponse.json(
    { error: rateLimitMessage(decision.retryAfterSeconds) },
    { status: 429, headers: { "Retry-After": String(decision.retryAfterSeconds) } }
  );
}
