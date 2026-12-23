import { expect, test, type Page } from "@playwright/test";

// Read-only, signed-out checks. Headings of CMS pages can be edited by an
// admin, so only their presence is asserted.

async function open(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), `status of ${path}`).toBe(200);
  await expect(page.locator("h1").first()).toBeVisible();
}

for (const path of ["/", "/about", "/blog", "/contact", "/faq", "/how-it-works", "/marketplace", "/pricing", "/privacy", "/terms"]) {
  test(`${path} loads with a heading`, async ({ page }) => {
    await open(page, path);
  });
}

// These pages read the database: they show results or their empty message.
const listings = [
  { path: "/find-braiders", empty: "No braiders match your filters" },
  { path: "/find-salons", empty: "No salons match your filters" },
  { path: "/opportunities", empty: "No openings match your search" },
];

for (const { path, empty } of listings) {
  test(`${path} shows results or an empty message`, async ({ page }) => {
    await open(page, path);
    const result = page.locator(`a[href^="${path}/"]`).first();
    await expect(result.or(page.getByText(empty))).toBeVisible();
  });
}

test("signed-out visitors to /dashboard are sent to sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("the sign-in page shows its form", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.locator('input[name="identifier"]')).toBeVisible();
});

test("the health check reports the app and database as up", async ({ request }) => {
  const response = await request.get("/api/health?db=1");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ ok: true, database: "up" });
});
