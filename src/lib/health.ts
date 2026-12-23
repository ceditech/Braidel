/**
 * Health result for /api/health. The response never carries error details,
 * because the route is public.
 */
export type HealthResult = {
  status: 200 | 503;
  body: { ok: boolean; database?: "up" | "down" };
};

export async function checkHealth(
  probeDatabase?: () => Promise<unknown>,
  timeoutMs = 8000
): Promise<HealthResult> {
  if (!probeDatabase) return { status: 200, body: { ok: true } };

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      probeDatabase(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Database check timed out")), timeoutMs);
      }),
    ]);
    return { status: 200, body: { ok: true, database: "up" } };
  } catch (error) {
    console.error("[health] database check failed:", error instanceof Error ? error.name : "unknown");
    return { status: 503, body: { ok: false, database: "down" } };
  } finally {
    clearTimeout(timer);
  }
}
