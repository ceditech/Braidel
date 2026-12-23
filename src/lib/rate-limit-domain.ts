/** Per-user limits on write actions, counted in fixed windows. */
export const RATE_LIMITS = {
  message: { limit: 20, windowSeconds: 60 },
  application: { limit: 10, windowSeconds: 3600 },
  portfolioUpload: { limit: 20, windowSeconds: 3600 },
  onboarding: { limit: 10, windowSeconds: 3600 },
} as const;

export type RateLimitAction = keyof typeof RATE_LIMITS;

/** Records one attempt and reports the totals of the current window. */
export type RateLimitHit = (
  key: string,
  windowSeconds: number
) => Promise<{ count: number; retryAfterSeconds: number }>;

export type RateLimitDecision = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/**
 * A broken counter must not stop people using the app, so a failing store
 * allows the request and reports the error.
 */
export async function decideRateLimit(
  action: RateLimitAction,
  subject: string,
  hit: RateLimitHit,
  onError: (error: unknown) => void
): Promise<RateLimitDecision> {
  const { limit, windowSeconds } = RATE_LIMITS[action];
  try {
    const { count, retryAfterSeconds } = await hit(`${action}:${subject}`, windowSeconds);
    if (count <= limit) return { allowed: true };
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterSeconds)) };
  } catch (error) {
    onError(error);
    return { allowed: true };
  }
}

export function rateLimitMessage(retryAfterSeconds: number): string {
  const wait =
    retryAfterSeconds <= 60 ? "in a minute" : `in about ${Math.ceil(retryAfterSeconds / 60)} minutes`;
  return `Too many attempts. Please try again ${wait}.`;
}
