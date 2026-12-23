/**
 * Shared Sentry settings for server and browser. Sentry stays off wherever
 * NEXT_PUBLIC_SENTRY_DSN is not set.
 *
 * Privacy: the SDK collects identity, headers, bodies and query values by
 * default, so every category is switched off here. No session replay.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const environment = process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.VERCEL_ENV ?? process.env.NODE_ENV;

export const sentryOptions = {
  dsn,
  enabled: Boolean(dsn),
  environment,
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  enableLogs: true,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    stackFrameVariables: false,
  },
};
