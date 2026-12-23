import "server-only";

import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
  bookings,
  clientProfiles,
  notificationPreferences,
  ratings,
  reviewReminderEvents,
} from "@/db/schema";
import { createNotification } from "@/lib/notifications";
import { nextDueReviewReminder } from "@/lib/review-reminder-domain";

/**
 * Opportunistically sends the next due review reminder for a client's
 * completed, unreviewed bookings — capped at 5 per booking, spaced per
 * REMINDER_SCHEDULE, stopping immediately once a review exists.
 *
 * There is no background scheduler in this app, so this runs on notification
 * fetch instead of a cron job (in-app only, per the plan's "can remain
 * internal/in-app first" note).
 *
 * Idempotent two ways: the (bookingId, reminderNumber) unique constraint on
 * review_reminder_events, and createNotification's own eventKey uniqueness.
 */
export async function backfillDueReviewReminders(userId: string): Promise<void> {
  const [prefs] = await db
    .select({ activity: notificationPreferences.activity })
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);
  if (prefs && !prefs.activity) return;

  const [clientProfile] = await db
    .select({ id: clientProfiles.id })
    .from(clientProfiles)
    .where(eq(clientProfiles.userId, userId))
    .limit(1);
  if (!clientProfile) return;

  const dueBookings = await db
    .select({
      id: bookings.id,
      serviceName: bookings.serviceName,
      endsAt: bookings.endsAt,
    })
    .from(bookings)
    .leftJoin(ratings, eq(ratings.bookingId, bookings.id))
    .where(
      and(
        eq(bookings.clientProfileId, clientProfile.id),
        eq(bookings.status, "completed"),
        isNull(ratings.id)
      )
    );
  if (!dueBookings.length) return;

  const now = Date.now();

  for (const booking of dueBookings) {
    const sentRows = await db
      .select({ reminderNumber: reviewReminderEvents.reminderNumber, sentAt: reviewReminderEvents.sentAt })
      .from(reviewReminderEvents)
      .where(eq(reviewReminderEvents.bookingId, booking.id))
      .orderBy(desc(reviewReminderEvents.sentAt));

    const reminderNumber = nextDueReviewReminder({ endsAt: booking.endsAt, sent: sentRows, now });
    if (reminderNumber === null) continue;

    await db
      .insert(reviewReminderEvents)
      .values({ bookingId: booking.id, reminderNumber })
      .onConflictDoNothing({
        target: [reviewReminderEvents.bookingId, reviewReminderEvents.reminderNumber],
      });

    await createNotification({
      userId,
      type: "review",
      title: "How was your appointment?",
      body: `Share a quick review of your ${booking.serviceName} — it helps other clients and only takes a minute.`,
      href: `/dashboard/appointments?booking=${booking.id}`,
      eventKey: `review-reminder:${booking.id}:${reminderNumber}`,
    });
  }
}
