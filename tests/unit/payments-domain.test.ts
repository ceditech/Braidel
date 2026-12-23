import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertCents,
  assertCurrency,
  calculatePaymentSplit,
  isPaymentAccountReady,
  isTerminalBookingPaymentStatus,
} from "@/lib/payments-domain";

test("splits a charge and never loses a cent", () => {
  assert.deepEqual(calculatePaymentSplit({ amountCents: 10_000, platformFeeBps: 1500 }), {
    amountCents: 10_000,
    applicationFeeCents: 1500,
    providerGrossCents: 8500,
  });
  for (const amountCents of [0, 1, 99, 333, 12_345]) {
    const split = calculatePaymentSplit({ amountCents, platformFeeBps: 1250 });
    assert.equal(split.applicationFeeCents + split.providerGrossCents, amountCents);
  }
});

test("accepts the 0% and 100% fee limits", () => {
  assert.equal(calculatePaymentSplit({ amountCents: 500, platformFeeBps: 0 }).applicationFeeCents, 0);
  assert.equal(calculatePaymentSplit({ amountCents: 500, platformFeeBps: 10_000 }).providerGrossCents, 0);
});

test("rejects invalid amounts, fees and currencies", () => {
  for (const bad of [-1, 1.5, Number.NaN]) {
    assert.throws(() => assertCents(bad));
  }
  for (const platformFeeBps of [-1, 10_001, 12.5]) {
    assert.throws(() => calculatePaymentSplit({ amountCents: 100, platformFeeBps }));
  }
  assert.doesNotThrow(() => assertCurrency("USD"));
  assert.throws(() => assertCurrency("usd"));
  assert.throws(() => assertCurrency("US"));
});

test("classifies account and payment statuses", () => {
  assert.equal(isPaymentAccountReady("active"), true);
  assert.equal(isPaymentAccountReady("restricted"), false);
  assert.equal(isTerminalBookingPaymentStatus("refunded"), true);
  assert.equal(isTerminalBookingPaymentStatus("partially_refunded"), false);
});
