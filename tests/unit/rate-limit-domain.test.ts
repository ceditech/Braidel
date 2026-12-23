import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decideRateLimit,
  rateLimitMessage,
  RATE_LIMITS,
  type RateLimitHit,
} from "../../src/lib/rate-limit-domain";

const countIs =
  (count: number, retryAfterSeconds = 30): RateLimitHit =>
  async () => ({ count, retryAfterSeconds });

const noError = () => assert.fail("no error expected");

test("allows up to the limit and blocks the next attempt", async () => {
  const { limit } = RATE_LIMITS.message;
  assert.deepEqual(await decideRateLimit("message", "u1", countIs(limit), noError), { allowed: true });
  assert.deepEqual(await decideRateLimit("message", "u1", countIs(limit + 1, 12.2), noError), {
    allowed: false,
    retryAfterSeconds: 13,
  });
});

test("counts each action and user separately", async () => {
  const keys: string[] = [];
  const hit: RateLimitHit = async (key) => {
    keys.push(key);
    return { count: 1, retryAfterSeconds: 60 };
  };
  await decideRateLimit("message", "u1", hit, noError);
  await decideRateLimit("application", "u1", hit, noError);
  await decideRateLimit("message", "u2", hit, noError);
  assert.equal(new Set(keys).size, 3);
});

test("allows the request and reports when the counter fails", async () => {
  const errors: unknown[] = [];
  const failing: RateLimitHit = async () => {
    throw new Error("database down");
  };
  assert.deepEqual(await decideRateLimit("onboarding", "u1", failing, (e) => errors.push(e)), {
    allowed: true,
  });
  assert.equal(errors.length, 1);
});

test("tells the user how long to wait", () => {
  assert.match(rateLimitMessage(30), /in a minute/);
  assert.match(rateLimitMessage(3000), /in about 50 minutes/);
});
