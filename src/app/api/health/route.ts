import { sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { checkHealth } from "@/lib/health";

export const dynamic = "force-dynamic";

/** `/api/health` checks the app; `?db=1` also runs a trivial database query.
 *  The database check is opt-in so frequent pings do not keep Neon awake. */
export async function GET(req: NextRequest) {
  const withDatabase = req.nextUrl.searchParams.get("db") === "1";
  const { status, body } = await checkHealth(
    withDatabase ? () => db.execute(sql`select 1`) : undefined
  );
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
