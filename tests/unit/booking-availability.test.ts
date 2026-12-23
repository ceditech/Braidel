import assert from "node:assert/strict";
import { test } from "node:test";
import { Temporal } from "@js-temporal/polyfill";
import {
  getAvailabilitySlots,
  isValidTimezone,
  localDateTimeToInstant,
  slotIsAvailable,
} from "@/lib/booking-availability";

// Monday, January 11, 2027, New York (UTC-5): 09:00 local is 14:00Z.
const rule = {
  id: "r1",
  dayOfWeek: 1,
  startTime: "09:00",
  endTime: "11:00",
  isActive: true,
  effectiveFrom: null,
  effectiveUntil: null,
};
const base: Parameters<typeof getAvailabilitySlots>[0] = {
  timezone: "America/New_York",
  durationMinutes: 60,
  maxConcurrentBookings: 1,
  startDate: "2027-01-11",
  days: 1,
  rules: [rule],
  exceptions: [],
  providerBookings: [],
  now: Temporal.Instant.from("2027-01-01T00:00:00Z"),
};
const times = (input: Parameters<typeof getAvailabilitySlots>[0]) =>
  getAvailabilitySlots(input).map((slot) => slot.localTime);

test("offers 30-minute starts that finish inside the window", () => {
  assert.deepEqual(times(base), ["09:00", "09:30", "10:00"]);
});

test("ignores inactive, other-day and expired rules", () => {
  for (const change of [{ isActive: false }, { dayOfWeek: 2 }, { effectiveUntil: "2027-01-10" }]) {
    assert.deepEqual(times({ ...base, rules: [{ ...rule, ...change }] }), []);
  }
});

test("removes slots taken by the provider or the client, respecting capacity", () => {
  const busy = [{ startsAt: "2027-01-11T14:00:00Z", endsAt: "2027-01-11T15:00:00Z" }];
  assert.deepEqual(times({ ...base, providerBookings: busy }), ["10:00"]);
  assert.deepEqual(times({ ...base, providerBookings: busy, maxConcurrentBookings: 2 }), ["09:00", "09:30", "10:00"]);
  assert.deepEqual(times({ ...base, clientBookings: busy, maxConcurrentBookings: 2 }), ["10:00"]);
});

test("applies unavailable and extra-available exceptions", () => {
  const blocked = {
    id: "e1",
    startsAt: "2027-01-11T14:00:00Z",
    endsAt: "2027-01-11T14:30:00Z",
    overrideType: "unavailable" as const,
    reason: "",
  };
  assert.deepEqual(times({ ...base, exceptions: [blocked] }), ["09:30", "10:00"]);
  const extra = {
    ...blocked,
    id: "e2",
    startsAt: "2027-01-11T18:00:00Z",
    endsAt: "2027-01-11T19:00:00Z",
    overrideType: "available" as const,
  };
  assert.deepEqual(times({ ...base, exceptions: [extra] }), ["09:00", "09:30", "10:00", "13:00"]);
});

test("enforces the 2-hour minimum lead time", () => {
  assert.deepEqual(times({ ...base, now: Temporal.Instant.from("2027-01-11T12:30:00Z") }), ["09:30", "10:00"]);
});

test("slotIsAvailable matches the generated slots", () => {
  assert.equal(slotIsAvailable({ ...base, startsAt: "2027-01-11T14:30:00Z" }), true);
  assert.equal(slotIsAvailable({ ...base, startsAt: "2027-01-11T14:15:00Z" }), false);
});

test("keeps wall-clock time across a daylight saving change", () => {
  assert.equal(localDateTimeToInstant("2027-03-13", "09:00", "America/New_York").toString(), "2027-03-13T14:00:00Z");
  assert.equal(localDateTimeToInstant("2027-03-14", "09:00", "America/New_York").toString(), "2027-03-14T13:00:00Z");
});

test("validates time zone names", () => {
  assert.equal(isValidTimezone("Africa/Lome"), true);
  assert.equal(isValidTimezone("Mars/Olympus"), false);
});
