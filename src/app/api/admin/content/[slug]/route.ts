import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { withBookingTransaction } from "@/db/booking-db";
import { cmsPages, cmsSections, marketplaceAdminActions } from "@/db/schema";
import { getMarketplaceAdminForApi } from "@/lib/admin-auth";
import { getMarketingPageSchema } from "@/content/marketing/registry";
import { isPlainObject, sanitizeSectionValue } from "@/lib/cms-sanitize";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const schema = getMarketingPageSchema(slug);
  if (!schema) {
    return NextResponse.json({ error: "Unknown page" }, { status: 404 });
  }

  const admin = await getMarketplaceAdminForApi();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const payload = await req.json().catch(() => ({}));
  const status = payload.status === "published" ? "published" : "draft";
  const sectionsInput = isPlainObject(payload.sections) ? payload.sections : {};

  const sanitized: Record<string, unknown> = {};
  for (const section of schema.sections) {
    if (!(section.key in sectionsInput)) continue;
    const clean = sanitizeSectionValue(section, sectionsInput[section.key]);
    if (clean === null) {
      return NextResponse.json(
        { error: `Invalid content for section "${section.key}"` },
        { status: 400 }
      );
    }
    sanitized[section.key] = clean;
  }

  const now = new Date();

  await withBookingTransaction(async (tx) => {
    const [existingPage] = await tx
      .select({ id: cmsPages.id })
      .from(cmsPages)
      .where(eq(cmsPages.slug, slug))
      .limit(1);

    const pageId =
      existingPage?.id ??
      (
        await tx
          .insert(cmsPages)
          .values({ slug, title: schema.title, status, updatedByUserId: admin.id, updatedAt: now })
          .returning({ id: cmsPages.id })
      )[0].id;

    if (existingPage) {
      await tx
        .update(cmsPages)
        .set({ status, updatedByUserId: admin.id, updatedAt: now })
        .where(eq(cmsPages.id, pageId));
    }

    for (const [key, value] of Object.entries(sanitized)) {
      await tx
        .insert(cmsSections)
        .values({ pageId, key, content: JSON.stringify(value), updatedAt: now })
        .onConflictDoUpdate({
          target: [cmsSections.pageId, cmsSections.key],
          set: { content: JSON.stringify(value), updatedAt: now },
        });
    }

    await tx.insert(marketplaceAdminActions).values({
      actorUserId: admin.id,
      targetType: "cms_page",
      targetId: pageId,
      action: status === "published" ? "cms_page_publish" : "cms_page_save",
      newState: JSON.stringify({ slug, status, sections: Object.keys(sanitized) }),
    });
  });

  revalidatePath("/dashboard/admin/content");
  revalidatePath(`/${slug}`);

  return NextResponse.json({ ok: true, status });
}
