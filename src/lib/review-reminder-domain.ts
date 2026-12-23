/** Workstream 6.6: capped review reminders. Timing is expressed as an offset
 *  from booking completion, matching docs/WORKSTREAM_6_TRUST_VERIFICATION_PLAN.md. */
const REMINDER_SCHEDULE = [
  { number: 1, afterMs: 24 * 60 * 60 * 1000 },
  { number: 2, afterMs: 3 * 24 * 60 * 60 * 1000 },
  { number: 3, afterMs: 7 * 24 * 60 * 60 * 1000 },
  { number: 4, afterMs: 14 * 24 * 60 * 60 * 1000 },
  { number: 5, afterMs: 30 * 24 * 60 * 60 * 1000 },
] as const;

/** This app has two opportunistic call sites for the same user (the
 *  notifications page's own server render, and the notification bell's
 *  client-side fetch), which can fire seconds apart on one visit. Without a
 *  floor, a booking with a multi-tier backlog could have two tiers advanced
 *  in that single visit instead of one. A 1-hour minimum gap between
 *  reminders *for the same booking* closes that without suppressing a
 *  legitimately separate reminder for a different unreviewed booking. Once a
 *  real cron replaces these call sites (invocations naturally ~24h apart),
 *  this floor becomes a no-op rather than needing to be removed. */
const MIN_GAP_BETWEEN_REMINDERS_MS = 60 * 60 * 1000;

/**
 * The reminder number to send now for one completed, unreviewed booking, or
 * null. `sent` must be ordered newest first.
 */
export function nextDueReviewReminder({
  endsAt,
  sent,
  now,
}: {
  endsAt: Date;
  sent: { reminderNumber: number; sentAt: Date }[];
  now: number;
}): number | null {
  const lastSentAt = sent[0]?.sentAt;
  if (lastSentAt && now - lastSentAt.getTime() < MIN_GAP_BETWEEN_REMINDERS_MS) return null;

  const sentNumbers = new Set(sent.map((row) => row.reminderNumber));
  const nextTier = REMINDER_SCHEDULE.find((tier) => !sentNumbers.has(tier.number));
  if (!nextTier) return null; // all 5 reminders already sent for this booking

  return now >= endsAt.getTime() + nextTier.afterMs ? nextTier.number : null;
}
