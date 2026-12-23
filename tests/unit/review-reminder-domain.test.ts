import assert from "node:assert/strict";
import { test } from "node:test";
import { nextDueReviewReminder } from "@/lib/review-reminder-domain";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const endsAt = new Date("2027-01-01T12:00:00Z");
const after = (ms: number) => endsAt.getTime() + ms;
const sent = (reminderNumber: number, atMs: number) => ({ reminderNumber, sentAt: new Date(after(atMs)) });

test("sends nothing before the first day, then reminder 1", () => {
  assert.equal(nextDueReviewReminder({ endsAt, sent: [], now: after(DAY - 1) }), null);
  assert.equal(nextDueReviewReminder({ endsAt, sent: [], now: after(DAY) }), 1);
});

test("advances one tier at a time, even with a backlog", () => {
  assert.equal(nextDueReviewReminder({ endsAt, sent: [], now: after(40 * DAY) }), 1);
  assert.equal(nextDueReviewReminder({ endsAt, sent: [sent(1, DAY)], now: after(2 * DAY) }), null);
  assert.equal(nextDueReviewReminder({ endsAt, sent: [sent(1, DAY)], now: after(3 * DAY) }), 2);
});

test("waits at least an hour between reminders for a booking", () => {
  const history = [sent(1, 40 * DAY)];
  assert.equal(nextDueReviewReminder({ endsAt, sent: history, now: after(40 * DAY + HOUR - 1) }), null);
  assert.equal(nextDueReviewReminder({ endsAt, sent: history, now: after(40 * DAY + HOUR) }), 2);
});

test("stops after five reminders", () => {
  const all = [5, 4, 3, 2, 1].map((number) => sent(number, number * DAY));
  assert.equal(nextDueReviewReminder({ endsAt, sent: all, now: after(90 * DAY) }), null);
});
