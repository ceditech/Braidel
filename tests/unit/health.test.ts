import assert from "node:assert/strict";
import { test } from "node:test";
import { checkHealth } from "@/lib/health";

test("reports the app as healthy without touching the database", async () => {
  assert.deepEqual(await checkHealth(), { status: 200, body: { ok: true } });
});

test("reports the database as up", async () => {
  assert.deepEqual(await checkHealth(async () => 1), { status: 200, body: { ok: true, database: "up" } });
});

test("answers 503 without details when the database fails or hangs", async (t) => {
  t.mock.method(console, "error", () => {});
  const down = { status: 503, body: { ok: false, database: "down" } };
  assert.deepEqual(
    await checkHealth(async () => {
      throw new Error("connection string leaked here");
    }),
    down
  );
  assert.deepEqual(await checkHealth(() => new Promise(() => {}), 10), down);
});
