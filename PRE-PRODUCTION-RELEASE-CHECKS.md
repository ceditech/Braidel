# Braidel Pre-Production Release Checks

> Dynamic production-readiness checklist for Braidel.
>
> **Current release posture:** **NO-GO — active development**
>
> **Last reviewed:** November 9, 2026

This document tracks work that must be implemented, configured, verified, or
approved before a production launch. It is not the general product backlog; use
[`docs/PROJECT_TRACKER.md`](docs/PROJECT_TRACKER.md) for feature progress.

## Production Reality Check (November 9, 2026)

The site is already live at `braidel.com`, but on a **development-grade setup**.
Treat the facts below as the starting point for every gate in this document.

- **Databases:** until November 9, 2026 production and local development shared
  one Neon database. Local development now uses the Neon branch `development`
  (a fork of `production`), and `db:seed`/`verify:booking` refuse production
  hosts, and the two branches have separate passwords. Vercel now has separate
  `DATABASE_URL` values: Production uses `production`, Preview uses `development`
  (verified November 10, 2026). The production password was rotated on November
  12, 2026. Seeded demo accounts are still present in the production data (an
  admin show/hide toggle is planned).
- **Clerk:** production now uses the Clerk production instance (November 10,
  2026) and the identity webhook is active. Existing accounts are re-linked by
  verified email on first sign-in (`npm run verify:clerk-link`). Preview and local
  keep the Clerk development instance. **Still open:** audit leftover accounts
  created under the development instance (they re-link when their owner signs
  in), and Vercel Hobby keeps runtime logs for only one hour, so webhook
  failures are visible mainly in Clerk's Message Attempts.
- **Dependencies:** `npm audit --omit=dev` reports 0 advisories since November 10, 2026
  (Next.js 16.4.6 and in-range updates). `npm audit` including dev dependencies still
  lists 14 (11 moderate, 3 high), all in unshipped tooling; tracked in the roadmap.
- **Quality gates:** no CI, no automated tests, no error monitoring, no rate
  limiting; full lint fails on 2 errors in the `Braidel Design System/`
  reference folder.
- **Known defects:** see the *Known Issues Backlog* group in
  [`docs/PROJECT_TRACKER.md`](docs/PROJECT_TRACKER.md) (portfolio upload failing
  in production, hardcoded public figures, and others).
- **Content:** Terms and Privacy are draft copy; the Contact page lists
  `hello@braid.el` and `@braid.el`, which are unverified placeholders.

## Maintenance Rules

- Update this file whenever a change introduces or modifies an external service,
  secret, environment variable, database migration, webhook, background task,
  authorization boundary, data-retention behavior, legal obligation, monitoring
  requirement, or rollback concern.
- Mark an item complete only after it has been verified in the target
  environment. Local success does not prove production readiness.
- Record evidence where practical: deployment URL, CI run, migration identifier,
  test date, dashboard delivery attempt, backup confirmation, or sign-off.
- Do not remove completed release gates. Keep them checked or move them to the
  Completed Evidence section so the launch history remains auditable.
- Keep this checklist aligned with `CLAUDE_HANDOFF.md`,
  `docs/PROJECT_TRACKER.md`, and `src/lib/roadmap.ts`.

## Status Legend

- `[x]` Implemented and verified at the scope stated.
- `[ ]` Required before production.
- **Deferred** means intentionally postponed during development, not optional.

## P0 Launch Gates

Production must not launch until every item in this section is complete.

### Deployment and CI

- [x] Create and link the production Vercel project. *(Vercel project `braidel`
      is linked to GitHub `ceditech/Braidel`; merges to `main` deploy to
      production. Confirmed August 30, 2026.)*
- [ ] Establish a stable staging or Preview environment for release-candidate
      testing. *(Per-branch Preview deployments exist, but they share the
      production database, so they are not a safe staging environment yet.)*
- [x] Configure the production domain and verify HTTPS. *(`braidel.com` and
      `www.braidel.com` are aliased to the production deployment and served over
      HTTPS; verified August 30, 2026.)*
- [ ] Add CI checks for TypeScript, ESLint, production build, and migration
      consistency.
- [ ] Make the full repository lint command pass. *(November 9, 2026: 2 errors
      remain, both in the `Braidel Design System/` reference folder, plus 60
      warnings. The earlier `Date.now()` render-time issue in
      `NewOpportunityClient.tsx` no longer reports.)*
- [ ] Require successful CI before production deployment.
- [ ] Pin and document the production Node.js runtime. *(The Vercel project is
      set to Node 24.x; it is not yet pinned in `package.json` `engines` or
      documented.)*
- [ ] Verify a production-equivalent build from a clean checkout.

### Environment and Secrets

- [ ] Configure and validate `DATABASE_URL` for the production Neon database.
- [x] Configure production `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
      `CLERK_SECRET_KEY`. *(Done November 10, 2026: Production-only variables
      for the Clerk production instance; Preview keeps the development keys.)*
- [x] Configure `CLERK_WEBHOOK_SIGNING_SECRET` after the production webhook
      endpoint is created. *(Done November 10, 2026, Production only, Secret.)*
- [ ] Configure `BLOB_READ_WRITE_TOKEN`; production portfolio uploads must not
      rely on the local filesystem fallback.
- [ ] Configure `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and
      `STRIPE_WEBHOOK_SECRET` before enabling checkout, Connect onboarding, or
      payment webhooks.
- [ ] Configure the canonical production application URL and all Clerk redirect
      URLs.
- [ ] Confirm no development, test, or seed secrets are present in production.
- [ ] Confirm secrets are stored only in the hosting provider and ignored local
      environment files, never in Git.
- [ ] Document secret rotation and emergency revocation ownership.

### Database and Data Safety

- [x] Use an isolated production database or Neon production branch. *(Neon
      project `Braidel` has branches `production` and `development`; local
      `.env.local` points at `development`. A canary write to `development` was
      verified absent from `production` on November 9, 2026.)*
- [x] Point Vercel Preview deployments at the `development` branch. *(Done
      November 10, 2026: `DATABASE_URL` is two Sensitive variables, Production
      and Preview. Verified on the PR #14 preview: it showed a change made only
      in `development` while braidel.com did not.)*
- [x] Give the `development` branch its own `neondb_owner` password. *(A Neon
      branch inherits its parent's role passwords; the `development` password was
      reset on November 9, 2026. Verified: passwords differ, the development
      password is rejected by the production host, and each credential works on
      its own host.)*
- [x] Rotate the production database password. *(Done November 12, 2026 (UTC).
      Neon shows `neondb_owner` changed at 01:27 UTC; 14 public pages returned
      200, the unsigned webhook 400, no error logs; the owner confirmed the
      admin portal and braider listings. Procedure: reset the password on the
      Neon `production` branch, paste the direct (not pooled) connection string
      into the Vercel Production `DATABASE_URL`, redeploy, verify. Expect
      database routes to fail between reset and redeploy (about 9 minutes this
      time). Instant rollback does not help, because older deployments hold the
      old password.)*
- [ ] Confirm all committed Drizzle migrations apply cleanly in a
      production-equivalent environment.
- [ ] Apply migration `0009_striped_black_knight.sql` to the production database
      before activating Clerk synchronization.
- [ ] Apply migration `0010_violet_bloodstrike.sql` before releasing the
      server-owned dashboard role flow.
- [ ] Verify migration `0010` backfills `users.onboarded_at` for every existing
      account while future Clerk-created, pre-onboarding users remain null.
- [ ] Apply migration `0011_white_rage.sql` before releasing booking
      configuration, availability, or appointment workflows.
- [ ] Verify migration `0011` creates one `client_profiles` row per Client and
      one correctly typed `service_providers` row per Salon or Braider profile.
- [ ] Apply migration `0012_slippery_tomas.sql` before releasing booking APIs;
      it adds provider concurrency capacity and client-scoped request
      idempotency.
- [ ] Apply migration `0013_funny_umar.sql` before releasing booking-scoped
      conversations, completed-booking provider reviews, or booking lifecycle
      notifications.
- [ ] Apply migration `0014_demonic_doctor_faustus.sql` before releasing review
      update notifications or review audit visibility.
- [ ] Apply migration `0015_cheerful_daredevil.sql` before activating payments;
      it adds provider payment accounts, booking payments, payment ledger
      entries, and Stripe webhook-event idempotency.
- [ ] Apply migration `0016_absurd_slyde.sql` before releasing provider review
      responses or review report intake; it adds provider response, response
      history, and review report tables.
- [ ] Apply migrations `0017`–`0024` to the isolated production database before
      the matching features are released: `0017` verification evidence, `0018`
      admin action ledger, `0019` internal `admin` role, `0020` user-account
      audit target, `0021` account status and provider visibility, `0022`
      review reminder events, `0023` CMS tables, `0024` CMS audit target. *(All
      are applied to the `production` branch, and `development` was forked from
      it after `0024`; `0024` was verified by a direct `pg_constraint` query on
      August 30, 2026. Future migrations should be applied to `development`
      first, then to `production` deliberately.)*
- [ ] Verify booking message/review context checks reject rows with no context
      or both application and booking contexts.
- [ ] Verify every editable review creates exactly one current `ratings` row and
      append-only `rating_history` rows for create/update audit visibility.
- [ ] Require every bookable provider to replace the safe `UTC` migration
      default with its real IANA timezone before setting
      `is_accepting_bookings = true`.
- [ ] Validate booking collision and capacity rules under concurrent requests;
      individual Braiders and multi-chair Salons require different semantics.
- [ ] Verify the production Node.js runtime supports the isolated Neon
      WebSocket Pool used by serializable booking mutations.
- [ ] Run `npm run verify:booking` against staging with disposable test
      identities and confirm the test booking is removed afterward.
- [ ] Test availability across daylight-saving changes, timezone boundaries,
      provider exceptions, lead time, Client conflicts, and month boundaries.
- [ ] Test stale optimistic versions, duplicate idempotency keys, transaction
      retries, duplicate payment records, webhook event replays, and
      simultaneous final-slot booking attempts.
- [ ] Review every pending migration for destructive or locking operations.
- [ ] Capture and verify a pre-launch backup or restorable Neon branch.
- [ ] Document database rollback and forward-fix procedures.
- [x] Prevent `npm run db:seed` from being run against production. *(Guard in
      `src/db/safety.ts`, also applied to `verify:booking`. It refuses production
      hostnames listed in `BRAIDEL_PRODUCTION_DB_HOSTS` (pooled or direct),
      refuses when that list is unset, and refuses when `NODE_ENV` or
      `VERCEL_ENV` is production. All paths validated November 9, 2026.)*
- [x] Confirm production queries do not merge development/demo rows. *(The
      `includeDemoRows()` helper was removed entirely in commit `1296d22` and
      verified August 29, 2026.)*
- [ ] Validate referential integrity and uniqueness for users, salons, braiders,
      opportunities, applications, messages, ratings, portfolio media, client
      profiles, service providers, service offerings, availability, bookings,
      booking status history, rating history, provider payment accounts,
      booking payments, payment ledger entries, and payment webhook events.

### Authentication and Authorization

- [x] Configure and test the Clerk Production instance. *(Done November 10,
      2026: domain braidel.com verified, Google + email code/password sign-in,
      admin signed in on braidel.com. Open: turn off the unused Username
      requirement and confirm the old development Clerk app is retired.)*
- [x] Unit tests for payment, availability, re-link, reminder and content rules
      pass with `npm test`. *(22 of 22, December 23, 2026.)*
- [x] Sentry in production: DSN and `SENTRY_AUTH_TOKEN` set in Vercel, source
      maps uploaded, a browser test error from braidel.com arrived, and "Prevent
      Storing of IP Addresses" is on. The live privacy page names Sentry.
      *(December 23, 2026.)*
- [ ] Rate limiting: migration 0025 applied to production **before** the code
      is deployed, then the counters confirmed to record after release.
- [x] An outside monitor watches braidel.com: Sentry "Uptime: braidel.com
      health" on `/api/health`, checks passing. *(December 23, 2026.)*
- [ ] A downtime alert email has been seen to arrive.
- [ ] The GitHub uptime workflow (includes the hourly database check) has run
      on its schedule. Manual run green and failure emails on; no scheduled run
      yet. *(December 23, 2026.)*
- [ ] Before each release, run `npm run test:smoke` locally and against the
      live site (`SMOKE_BASE_URL`). One-time per machine:
      `npx playwright install chromium`. *(15 of 15 on both, December 23, 2026.)*
- [x] An admin-role account missing from `BRAIDEL_ADMIN_EMAILS` sees a clear
      message, not a redirect loop. *(Checked on localhost December 23, 2026;
      admin with a listed email still reaches the portal.)*
- [x] Configure `BRAIDEL_ADMIN_EMAILS` in production. *(The admin portal and
      "Preview as" mode are in use on `braidel.com`; seen in the August 30, 2026
      issue screenshots.)*
- [ ] Verify with a real non-admin production account that `/dashboard/admin`,
      `/dashboard/admin/content`, `/tracker`, `/market-study`, and
      `/payment-system-design` redirect away, and that the `/api/admin/*` routes
      return 403. *(Server-side admin checks were added August 26, 2026; a
      dedicated non-admin denial test has not been recorded.)*
- [ ] Verify production sign-up, sign-in, sign-out, session expiry, and onboarding.
- [ ] Verify each real role can access only its authorized workflows.
- [ ] Verify direct navigation to a dashboard route for another role redirects
      to the signed-in account's dashboard without exposing role-specific data.
- [ ] Verify new Clerk identities cannot enter the dashboard until onboarding
      has explicitly selected a role and populated `users.onboarded_at`.
- [ ] Verify salon owners cannot mutate another salon's opportunities,
      applications, messages, settings, or ratings.
- [ ] Verify braiders cannot mutate another braider's applications, portfolio,
      settings, messages, or ratings.
- [ ] Confirm protected routes and APIs reject unauthenticated requests.
- [ ] Confirm public routes expose no private profile or account data.
- [ ] Verify account deletion behavior, data retention, and user-facing policy
      language agree.

## Clerk Webhook Activation

**Status: Active in production since November 10, 2026.**

Webhook activation is not a prerequisite for continued feature development.
It is a production launch gate because Clerk-side identity changes and deletion
events otherwise will not automatically synchronize to Neon.

### Already Implemented

- [x] Public route created at `/api/webhooks/clerk`.
- [x] Clerk signature verification implemented with `verifyWebhook()`.
- [x] `user.created`, `user.updated`, and `user.deleted` handlers implemented.
- [x] Identity updates are idempotent and preserve the role selected during
      onboarding.
- [x] Stale webhook events are ignored.
- [x] Deletions tombstone user identity data instead of cascading away
      marketplace history.
- [x] Deleted braider profiles and salon opportunities are deactivated.
- [x] Onboarding remains safe when the webhook creates the local user first.
- [x] Explicit onboarding completion prevents a webhook-created default Client
      identity from bypassing role selection.
- [x] Required lifecycle columns and one-profile-per-user constraints are
      represented by migration `0009_striped_black_knight.sql`.
- [x] `users.onboarded_at` and its existing-account backfill are represented by
      migration `0010_violet_bloodstrike.sql`.

### Staging Activation

- [ ] Establish a stable, publicly reachable staging URL.
- [ ] Confirm hosting-level deployment protection does not block Clerk's POST
      request to `/api/webhooks/clerk`.
- [ ] In the Clerk Development instance, create an endpoint ending in
      `/api/webhooks/clerk`.
- [ ] Subscribe only to `user.created`, `user.updated`, and `user.deleted`.
- [ ] Store that endpoint's signing secret as
      `CLERK_WEBHOOK_SIGNING_SECRET` in the staging environment.
- [ ] Redeploy staging after adding the secret.
- [ ] Send Clerk example deliveries for all three events and confirm HTTP 200.
- [ ] Run a real lifecycle test: create a user, update identity fields, then
      delete the test user.
- [ ] Verify the expected Neon insert, update, tombstone, and public-record
      deactivation behavior.
- [ ] Verify repeated and out-of-order deliveries remain idempotent.
- [ ] Review failed delivery logs and retry behavior.

### Production Activation

- [x] Create a separate endpoint in the Clerk Production instance using the
      stable production URL. *(https://www.braidel.com/api/webhooks/clerk)*
- [x] Subscribe to `user.created`, `user.updated`, and `user.deleted`.
- [x] Store the production endpoint's signing secret in the Vercel Production
      environment.
- [x] Redeploy production so the new environment variable is active.
- [x] Send and verify deliveries for all three events. *(Deliberately not
      Clerk's "Send example" button, whose fake users would create junk rows in
      the production database; a disposable real user was used instead.)*
- [ ] Audit existing Clerk and Neon users before launch; reconcile missing or
      stale identities because webhooks only guarantee future event delivery.
      *(Accounts from the development Clerk instance re-link by verified email
      when their owner first signs in; unclaimed rows, including seeded demo
      accounts, stay as they are.)*
- [x] Perform one controlled production lifecycle test with a disposable user.
- [ ] Confirm webhook failures are visible in operational monitoring. *(Partial:
      Clerk's Message Attempts lists every delivery; Vercel Hobby keeps runtime
      logs for one hour only. Covered by the monitoring item.)*
- [x] Record the endpoint owner, activation date, test evidence, and rotation
      procedure in Completed Evidence. *(Owner: the project owner; activated
      November 10, 2026; rotation: create the new signing secret in Clerk,
      update the Vercel Production variable, redeploy.)*

## Stripe Payments Activation

**Status: Deferred until Workstream 5 checkout and Connect routes are
implemented and a stable staging URL exists.**

Payments are not required for continued feature development, but they are a
production launch gate before charging Clients, collecting platform fees, or
paying Providers.

### Already Implemented

- [x] Payment foundation schema is represented by migration
      `0015_cheerful_daredevil.sql`.
- [x] Provider payment accounts, booking payments, payment ledger entries, and
      payment webhook event idempotency tables are modeled in Drizzle.
- [x] Integer-cent fee split helpers exist in `src/lib/payments-domain.ts`.
- [x] Protected internal payment design page exists at `/payment-system-design`
      and renders the committed architecture SVG plus launch-gate context.
- [x] Workstream 5 foundation manual QA passed for authenticated access,
      payment-table existence, no accidental live payment surface, and booking,
      messaging, and notification regression coverage.
- [x] Checkout, Connect onboarding, refunds, disputes, and payouts are not wired
      yet, so no money can move from this foundation alone.

### Required Before Any Live Payment Flow

- [ ] Finalize the product money model: Client-paid booking deposits or full
      payment, Provider/Salon subscriptions, transaction fee basis points,
      cancellation/no-show rules, refund windows, and payout timing.
- [ ] Keep the payment architecture decision record current:
      [`docs/PAYMENT_SYSTEM_ARCHITECTURE.md`](docs/PAYMENT_SYSTEM_ARCHITECTURE.md).
- [ ] Decide the Stripe Connect charge architecture and document why it fits
      Braidel's marketplace risk model.
- [ ] Implement Provider/Salon Connect onboarding, account status refresh, and
      payout-readiness warnings.
- [ ] Implement checkout/payment creation from authenticated server code only;
      calculate amounts and platform fees on the server.
- [ ] Implement Stripe webhook signature verification on raw request bodies and
      idempotent event handling using stored Stripe event IDs.
- [ ] Test successful payment, failed payment, authentication-required payment,
      retry/double-submit idempotency, refund, cancellation/no-show, webhook
      replay, and out-of-order webhook delivery in Stripe test mode.
- [ ] Verify no production checkout is reachable until live Stripe credentials,
      webhook endpoint, policy copy, support procedures, and monitoring are
      ready.
- [ ] Keep Salon-to-Braider in-app payment movement disabled until hiring
      agreement capture, support policy, tax posture, disputes, refunds, and
      payout operations are explicitly designed and approved.

## Deferred Feature Ledger

These items are intentionally postponed during active development. They are not
forgotten, and each should be revisited before production launch or before its
own workstream ships.

- **Clerk webhook activation:** implemented locally, but external endpoint
  activation waits for a stable staging or production URL.
- **External notification delivery:** in-app notification preferences are
  persisted, but email/push delivery workers are not implemented yet.
- **External calendar synchronization:** booking availability is internal first;
  Google/Outlook calendar sync remains deferred.
- **Recurring appointments:** recurring provider availability exists, but
  recurring customer appointments remain deferred.
- **Provider payouts and commissions:** Workstream 5 schema foundation exists,
  but Connect onboarding, live checkout, platform-fee capture, refunds,
  disputes, payout records, and reconciliation remain deferred until the
  payment product policy is finalized.
- **Salon-to-Braider payments:** agreement capture is required future product
  functionality, but in-app money movement is deferred. The first version should
  record agreed rate, compensation type, work/completion status, and external
  payment confirmation. Stripe-managed Salon-to-Braider payments should wait
  until marketplace policy, support, disputes, tax posture, and payout
  operations are mature.
- **Provider review response and disputes:** `/dashboard/reviews` now has the
  first provider response and report-intake implementation, and manual QA
  passed August 1, 2026. Moderation policy, admin review queues, public dispute
  labels, and formal dispute resolution remain deferred Workstream 6 follow-ups
  before launch.
- **Automated review reminders:** implemented and QA-passed August 29, 2026
  (migration `0022`; capped, idempotent, stops once a review exists), but it
  runs opportunistically from the notifications API/page because the app has no
  scheduler. Before scaled bookings, replace that trigger with a real scheduled
  job; the per-booking minimum gap becomes a no-op at that point.
- **Review disputes and moderation:** review audit history exists; dispute,
  moderation, and marketplace administration flows belong to Workstream 6.
- **Trust and verification implementation:** Workstream 6 is planned in
  [`docs/WORKSTREAM_6_TRUST_VERIFICATION_PLAN.md`](docs/WORKSTREAM_6_TRUST_VERIFICATION_PLAN.md).
  Provider reviews dashboard is manual-QA passed. Provider review responses and
  report intake are implemented and manual-QA passed. Verification evidence
  foundation is implemented and manual-QA passed. Admin moderation is
  implemented and QA-passed August 29, 2026, except the verification and
  review-report approve/reject decision actions, which have not been exercised.
  Marketplace trust signals and capped review reminders are implemented. Still
  open: sensitive evidence file upload, formal dispute resolution and appeals,
  and removing the hardcoded salon About cards and "Vetted braiders" claim.

## Storage and Media

- [ ] Provision the production Vercel Blob store and token. **Failing
      today (cause confirmed November 9, 2026):** braider portfolio uploads
      failed on `braidel.com` (reported August 26, 2026), and
      `BLOB_READ_WRITE_TOKEN` does not exist in any Vercel environment, so
      `src/lib/portfolio-storage.ts` throws "Portfolio storage is not configured"
      in production. Create a Vercel Blob store and connect it to the project.
- [ ] Verify upload, read, and delete flows against production-equivalent Blob
      storage.
- [ ] Confirm file type, file size, count, and ownership limits are enforced.
- [ ] Confirm deleted portfolio records and Blob objects follow the intended
      retention policy.
- [ ] Verify media URLs, image optimization, and fallbacks on desktop and mobile.
- [ ] Confirm local upload directories cannot be used in production.

## Product and Quality

- [ ] Complete production-critical Terms of Service and Privacy Policy pages.
      *(Pages are live at `/terms` and `/privacy` with clearly marked draft
      copy; they need legal review and edits to match real data handling.)*
- [ ] Confirm the contact channels on `/contact` are real: `hello@braid.el`
      (mailbox) and `instagram.com/braid.el` are placeholders in
      `src/content/marketing/contact.ts` and are not verified.
- [ ] Business review of all marketing copy (Pricing, How It Works, About, FAQ,
      Blog). The copy was drafted without stakeholder input and is editable at
      `/dashboard/admin/content`.
- [ ] Exercise the CMS editor on production with a real admin account (edit,
      save draft, publish, confirm the public page and meta description update),
      then revert any test content.
- [ ] Resolve or consciously defer every item in the *Known Issues Backlog*
      group of `docs/PROJECT_TRACKER.md`, including removing fabricated public
      figures (`/marketplace` stats, `FindBraidersClient` headline count).
- [ ] Ensure consent, deletion, retention, and contact language match actual app
      behavior.
- [ ] Complete critical end-to-end tests for salon, braider, and client
      workflows.
- [ ] Test empty, loading, error, unauthorized, and stale-data states.
- [ ] Verify responsive behavior on supported mobile and desktop viewports.
- [ ] Verify dashboard shell mobile behavior: bottom navigation, More drawer,
      role-specific actions, and no horizontal overflow on supported widths.
- [ ] Verify dashboard header contrast in light and dark themes, including
      notification controls and primary action buttons.
- [ ] Complete keyboard, focus, form-label, contrast, and screen-reader checks.
- [ ] Verify notification counts, deep links, read state, and preferences.
- [ ] Verify messaging participant authorization and unread-state behavior.
- [ ] Verify application status transitions and rating eligibility rules.
- [ ] Verify Client, Braider, and Salon appointment calendars, setup flows,
      lifecycle actions, empty states, and responsive drawers.
- [ ] Verify booking confirmations, changes, and cancellations remain visible
      in status history even before external delivery is implemented.
- [ ] Verify booking lifecycle notifications deep-link to the relevant
      appointment or booking conversation for Client, Braider, and Salon roles.
- [ ] Verify completed Client bookings can create and edit exactly one provider
      review, while incomplete appointments and non-client roles cannot review.
- [ ] Verify provider verification evidence submission, submit-for-review,
      status history, role scoping, and locked submitted-state behavior.
- [ ] Run a production smoke test without development/demo fallbacks.

## Security and Operations

- [x] Complete dependency and vulnerability review. *(Done November 10, 2026:
      production audit is clean (0). Dev-tooling advisories are tracked separately.
      History: `npm audit --omit=dev`:
      11 advisories on November 9, 2026, 3 after PR A on November 10: updated
      `undici`, `nanoid`, `source-map-js`, `baseline-browser-mapping`, `@vercel/blob` 2.9.0,
      `@vercel/oidc`, and an `overrides` pin of `@vercel/cli-config` to 0.3.8 for the
      zod advisory (every `@vercel/oidc` 3.x pins a vulnerable zod; the fixed 4.x is a
      major outside `@vercel/blob`'s range). Remaining: `next` (critical), `postcss`,
      `sharp`, fixed by upgrading Next.js 16.2.7 to 16.4.6 in PR B. Remove the
      override once `@vercel/blob` depends on a fixed `@vercel/oidc`.)*
- [ ] Review server logs to ensure secrets and sensitive payloads are not logged.
- [ ] Add rate limiting or abuse controls to sensitive public and write routes.
- [ ] Configure runtime error monitoring and alert ownership.
- [ ] Configure availability monitoring for the production site and critical APIs.
- [ ] Define log retention and access controls.
- [ ] Document incident response, rollback, database recovery, and secret
      rotation procedures.
- [ ] Confirm webhook, database, Clerk, and Blob failure modes degrade safely.
- [ ] Define launch-day monitoring coverage and escalation contacts.

## Release-Candidate Verification

- [ ] Production build passes from the release commit.
- [ ] TypeScript passes with no errors.
- [ ] Full ESLint passes with no errors.
- [ ] All migrations are committed, reviewed, and applied.
- [ ] All P0 launch gates are complete.
- [ ] Staging acceptance test is signed off.
- [ ] Production environment variables are reviewed by two people where possible.
- [ ] Rollback target and database recovery point are recorded.
- [ ] Final production smoke test passes.

## Launch Sign-Off

| Area | Owner | Status | Evidence / Date |
|---|---|---|---|
| Product | TBD | Pending | |
| Engineering | TBD | Pending | |
| Database | TBD | Pending | |
| Authentication | TBD | Pending | |
| Payments | TBD | Pending | |
| Security / Privacy | TBD | Pending | |
| Operations | TBD | Pending | |

## Completed Evidence

Add dated entries here as production gates are verified.

- **July 18, 2026:** Clerk webhook handler, onboarding race protection, identity
  lifecycle schema, and migration `0009_striped_black_knight.sql` were
  implemented. TypeScript, focused lint, and production build passed locally.
  External Clerk endpoint activation remains deferred.
- **July 25, 2026:** Server-owned single-role dashboard state, explicit
  onboarding completion, Client dashboard/settings foundations, and
  role-compatible page redirects were implemented. Migration
  `0010_violet_bloodstrike.sql` was applied to the configured development Neon
  database and all 16 existing user rows were verified as backfilled;
  TypeScript, focused lint, and the production build passed. Staging three-role
  acceptance testing remains required.
- **July 25, 2026:** Booking-domain migration `0011_white_rage.sql` was applied
  to the configured development Neon database. Read-only verification confirmed
  `1/1` Client profile, `8/8` Salon providers, and `7/7` Braider providers.
  Provider booking remains disabled by default until each provider has a real
  timezone, service, and availability configuration.
- **July 26, 2026:** Booking APIs and role-aware appointment/calendar UI were
  implemented. Migration `0012_slippery_tomas.sql` was applied to the configured
  development Neon database; the refreshed seed created bookable Braiders,
  Salons, services, schedules, and a Client identity. TypeScript, focused lint,
  production build, and the reversible `npm run verify:booking` lifecycle smoke
  passed locally. Staging concurrency, runtime, timezone, and three-role
  acceptance checks remain launch gates.
- **July 27, 2026:** Public and dashboard mobile responsiveness were tightened,
  including dashboard bottom navigation, More drawer behavior, public mobile
  navigation, and directory/detail stacking. Dashboard dark-mode topbar styling
  now uses semantic navigation tokens so header contrast follows the active
  theme. TypeScript, focused lint, production build, and whitespace checks passed
  locally; authenticated visual verification should still be repeated in staging.
- **July 27, 2026:** Booking-aware conversations, reviews, and notifications
  were implemented. Migration `0013_funny_umar.sql` was applied to the
  configured development Neon database, adding booking-scoped messages/reviews
  and booking notification events. TypeScript, focused lint, production build,
  whitespace checks, and the reversible `npm run verify:booking` lifecycle smoke
  passed locally; staging role-flow and deep-link verification remain launch
  gates.
- **July 31, 2026:** Review update hardening was implemented and verified.
  Migration `0014_demonic_doctor_faustus.sql` was applied to the configured
  development Neon database, adding append-only `rating_history` audit rows.
  Existing booking reviews were backfilled into the audit trail. TypeScript,
  focused lint, production build, whitespace checks, and the reversible
  `npm run verify:booking` lifecycle smoke passed locally. Manual six-step QA
  passed for Client review edits, Provider update notifications, Provider and
  Client drawer review/history visibility, and old application
  messaging/review regression checks. Staging acceptance remains a launch gate.
- **July 31, 2026:** Workstream 5 payment foundation was started. Migration
  `0015_cheerful_daredevil.sql` was applied to the configured development Neon
  database for provider payment accounts, booking payments, payment ledger
  entries, and Stripe webhook-event idempotency. Read-only verification
  confirmed all four payment tables exist. `src/lib/payments-domain.ts` adds
  server-side integer-cent split helpers. TypeScript and focused ESLint passed
  locally. Stripe Connect, checkout, live payment capture, refunds, disputes,
  payouts, and payment webhooks remain launch-gated and intentionally inactive.
- **July 31, 2026:** Workstream 5 payment architecture decision record was
  added in `docs/PAYMENT_SYSTEM_ARCHITECTURE.md` with a reusable SVG diagram at
  `docs/payment-system-architecture.svg`. Client-to-Provider booking payments
  remain the primary Stripe Connect launch track. Salon-to-Braider payment
  movement is deferred, but agreement/payment-status capture is documented as a
  required future product surface.
- **July 31, 2026:** Added the protected `/payment-system-design` Insights page
  for team and stakeholder review of the payment architecture diagram, launch
  boundaries, data model, QA scope, and Stripe activation gates.
- **July 31, 2026:** Workstream 5 foundation manual QA passed. Verified
  authenticated access to `/payment-system-design`, existence of all four
  payment foundation tables in Neon, absence of accidental checkout/Connect/
  refund/payout surfaces, and no regressions in booking request/confirmation,
  booking messages, and notifications. Live Stripe-flow QA remains deferred
  until those flows are intentionally implemented.
- **July 31, 2026:** Workstream 6 planning was recorded in
  `docs/WORKSTREAM_6_TRUST_VERIFICATION_PLAN.md`.
- **July 31, 2026:** Workstream 6 implementation started with a provider-only
  Reviews dashboard at `/dashboard/reviews`, using completed-booking reviews and
  append-only `rating_history` data.
- **August 1, 2026:** Workstream 6.1 provider Reviews dashboard manual QA
  passed. Verified Salon owner access, Braider access, Client redirect
  protection, provider-scoped review data, populated review details,
  appointment deep links, and responsive light/dark smoke checks. Remaining
  Workstream 6 trust features include review responses/disputes, verification
  evidence, admin moderation, marketplace trust badges, and capped review
  reminders.
- **August 1, 2026:** Workstream 6.2 provider review response and report intake
  implementation and manual QA passed. Migration `0016_absurd_slyde.sql` added
  protected provider response create/update APIs, Client notifications for
  response changes, append-only response history, one provider report per
  review, and appointment drawer visibility for provider responses. The
  migration was applied to the configured development Neon database. Manual QA
  covered response create/update, Client notification delivery, appointment
  drawer response visibility, response history, report intake, report status
  locking, and role-compatible access smoke checks. Staging/production
  migration application remains a launch gate.
- **August 1, 2026:** Workstream 6.3 verification evidence foundation
  implementation added migration `0017_flat_leopardon.sql`, provider
  verification profiles, evidence records, append-only status history,
  provider-only `/dashboard/verification`, protected evidence submission and
  submit-for-review APIs, and a provider self-notification after submission.
  The migration was applied to the configured development Neon database. Manual
  QA passed August 9, 2026, and staging/production migration application
  remains a launch gate.
- **August 8, 2026:** Workstream 6.3 QA follow-up added proof-quality
  enforcement and reviewer guidance. Evidence requires either a
  reviewer-accessible reference link or at least 40 characters of proof details;
  title-only records do not count toward submit readiness. Pre-production QA
  should confirm tooltip guidance, no-link fallback evidence, invalid URL
  rejection, and title-only rejection across Salon owner and Braider accounts.
- **August 9, 2026:** Workstream 6.3 manual QA passed. Workstream 6.4
  admin/moderation implementation added migration `0018_spooky_tattoo.sql`,
  `marketplace_admin_actions`, allowlist-gated `/dashboard/admin`, verification
  decision APIs, review report decision APIs, provider notifications, and
  verified-flag updates. Migration `0018_spooky_tattoo.sql` was applied to the
  configured development Neon database. Before production, configure
  `BRAIDEL_ADMIN_EMAILS`, apply the migration in staging/production, and
  manually QA non-admin access denial, verification approve/reject flows, review
  report resolution, audit ledger rows, notifications, and verified badge
  readiness.
- **August 9, 2026:** Admin onboarding hardening added migration
  `0019_curved_silver_centurion.sql`, the internal `admin` user role, and a
  dedicated `/admin/sign-up` -> `/admin/setup` activation path. Pre-production
  QA must confirm allowlisted admins are not forced through marketplace role
  onboarding and that existing onboarded marketplace accounts are not silently
  converted into admin accounts.
- **August 26, 2026:** Admin hardening and tooling. `isMarketplaceAdmin` now
  requires both an allowlisted `BRAIDEL_ADMIN_EMAILS` entry and
  `users.role = 'admin'`; `requireMarketplaceAdmin()` was added to the Tracker,
  Market Study, and Payment System Design pages; admin "Preview as" mode and the
  Performance charts were added. Migrations `0019`, `0020`, and `0021` were
  applied to the (shared) Neon database. Staging/production isolation remains a
  launch gate.
- **August 27–29, 2026:** Trust signals (Slice 6.5) and capped review reminders
  (Slice 6.6) implemented; migration `0022_messy_red_hulk.sql` applied. Live
  manual QA with the project owner on August 29 passed for the trust signals,
  review reminders (two issues found and fixed during QA), and the admin
  lifecycle actions (suspend/restore, unlist/relist, promote). It also found and
  fixed a cross-user data leak: `includeDemoRows()` merged other users'
  applications and messages in every non-production environment (commit
  `1296d22`; helper removed). Verification and review-report approve/reject
  decisions were not exercised.
- **August 28–30, 2026:** Marketing pages and the CMS shipped (PR #11, PR #12).
  Migrations `0023_add_cms_pages_and_sections.sql` and
  `0024_widen_admin_actions_target_type.sql` applied; `0024` verified by a direct
  `pg_constraint` query against the Neon database. The eight public marketing
  pages were spot-checked on `braidel.com` (content, accordion, contact links,
  footer links, no console errors); `/pricing` is intentionally unlinked.
  `/dashboard/admin/content` correctly redirects unauthenticated visitors to
  sign-in; the editor itself has not been exercised on production.
- **November 9, 2026:** Full status audit. Findings recorded in the Production
  Reality Check above and in the *Production Readiness & Hardening* and *Known
  Issues Backlog* groups of `docs/PROJECT_TRACKER.md`: shared dev/prod database,
  Clerk Development mode on production, 11 dependency advisories (1 critical),
  no CI or automated tests, no monitoring or rate limiting, and several
  user-visible defects. The release posture stays **NO-GO**.
- **November 9, 2026:** Environment isolation (roadmap item "Isolate the
  production database from development"). Created the Neon branch `development`
  (fork of `production`, own compute endpoint) with `neonctl`, pointed the local
  `.env.local` at it, and recorded the production hostname in
  `BRAIDEL_PRODUCTION_DB_HOSTS`. Added `src/db/safety.ts` (fail-closed guard) to
  `db:seed` and `verify:booking`, plus `npm run db:target`, and `db:migrate` now
  prints its target first. Verified: `db:target` reports a non-production host;
  seed and verify refuse the production host (direct and pooled), an unset host
  list, and a production environment flag; `db:migrate` and `verify:booking`
  succeed on `development`; a canary row written to `development` was absent from
  `production` (read-only check) and was removed. Findings from the Vercel
  project: `DATABASE_URL` is one sensitive variable scoped to Production and
  Preview (so previews still hit production); the Clerk keys are also shared with
  Preview; `BLOB_READ_WRITE_TOKEN` and `CLERK_WEBHOOK_SIGNING_SECRET` are not set
  anywhere. Follow-up the same day: reset the `development` role password
  (the branch had inherited production's) and verified the credentials are now
  separate; narrowed the Vercel `DATABASE_URL` to Production only. Open: add the
  Preview-scoped `DATABASE_URL` for `development`, and rotate the production
  password.

- **November 10, 2026 (item 2, phase A):** Added email re-linking for a Clerk
  instance change: `src/lib/clerk-link-domain.ts` (rules),
  `relinkClerkIdentityByEmail` in `src/lib/clerk-sync.ts`, used by the webhook
  sync, `requireOnboardedUser` (first sign-in miss) and the onboarding route.
  Links only a VERIFIED email to a live (not deleted) row, keeping role,
  onboarding and history; unverified or deleted rows are never linked and the
  webhook answers 200 `conflict` so Clerk does not retry forever. Verified:
  `npm run verify:clerk-link` (6 cases); a throwaway row on the `development`
  branch (unverified: untouched; verified: re-linked with role and onboarding
  kept; repeat: idempotent; unknown email: unchanged), then removed; `tsc` clean;
  lint clean on changed files. Same day: PR #14 (database isolation) merged;
  Preview-scoped `DATABASE_URL` verified on its preview deployment; production
  rebuilt healthy afterwards (pages 200, runtime logs free of database errors).
  Remaining for item 2: create the Clerk production instance and DNS, split the
  Vercel Clerk keys, then activate the webhook.

- **November 10, 2026 (item 2, activation):** Created the Clerk production
  instance for braidel.com (five CNAME records verified in GoDaddy DNS, SSL
  issued), enabled email code/password and Google with the project's own OAuth
  client, and split the Vercel Clerk variables: Production uses the live keys,
  Preview keeps the development keys. Redeployed production without build cache;
  verified the deployed page carries the live key for clerk.braidel.com and no
  reference to the development instance, pages return 200, and `/dashboard`
  redirects signed-out browsers to `/sign-in`. The admin signed in on braidel.com
  (Google and email code) and kept the admin role through the verified-email
  re-link. Created the webhook endpoint (user.created/updated/deleted) and its
  Production-only signing secret; an unsigned request returns 400. Lifecycle test
  with a disposable user: Clerk reported all three deliveries successful and the
  Neon row was tombstoned (name "Deleted User", email rewritten to the
  deleted.braidel.invalid form, role unchanged). The update step is confirmed by
  delivery only, because the later deletion overwrote the name. Runtime logs for
  the test were not available (Vercel Hobby retains one hour).

- **November 10, 2026 (item 3, PR A: dependency patches, low risk):** Updated
  `undici` 6.29.1, `nanoid` 3.3.20, `source-map-js` 1.2.2, `baseline-browser-mapping`
  2.11.35, `@vercel/blob` 2.9.0, `@vercel/oidc` 3.8.10, and added an npm `overrides`
  entry for `@vercel/cli-config` 0.3.8 (brings zod 4.6.7). `npm audit fix` was tried
  first and reverted: it rewrote about 245 lockfile entries. `npm audit --omit=dev`:
  11 to 3 advisories (all in the `next` group). Verified: `tsc` clean; lint at the
  usual baseline (62 problems, 2 errors in the design-system folder);
  `npm run build` succeeds; `npm run verify:clerk-link` passes; a production-mode
  smoke test returned 200 for /, /pricing, /find-braiders, /marketplace, /sign-in
  and /faq, a signed-out `/dashboard` redirects to the Clerk handshake, and
  `@vercel/blob` still exports `put` and `del`. Blob uploads were not exercised
  because `BLOB_READ_WRITE_TOKEN` is not set anywhere.

- **November 10, 2026 (item 3, PR B: Next.js 16.4.6):** Upgraded `next` and
  `eslint-config-next` from 16.2.7 to 16.4.6 (exact pins, kept in sync); sharp
  0.35.5 and a patched postcss came with it. Release notes for 16.3 and 16.4 were
  read first: nothing breaking for this app (the dev-only `/_next/webpack-hmr`
  endpoint became `/_next/hmr`). `npm audit --omit=dev`: 0 advisories (was 3 after
  PR A, 11 originally). Verified: `tsc` clean; lint at the baseline (62 problems,
  2 errors in the design-system folder); `npm run build` succeeds with the same
  route table; `npm run verify:clerk-link` passes; `npm run verify:booking` passes on
  the development database; a production-mode server returned 200 for the 15
  public pages, the pricing page title is intact, signed-out dashboard and API
  requests go to the Clerk handshake, the unsigned webhook is rejected, and the
  image optimizer returns 400 for a non-allowed host. Dev-only audit: 14
  advisories (11 moderate, 3 high) remain in tooling; `npm audit fix --force` would
  downgrade `drizzle-kit` to 0.18.1 and was not used.
