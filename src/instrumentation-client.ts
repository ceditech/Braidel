import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry-options";

Sentry.init({
  ...sentryOptions,
  integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
