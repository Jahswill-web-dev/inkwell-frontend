import { expect, test } from "@playwright/test";

const websiteId = "9d10854c-5fd5-49c0-abcc-62f3f556a832";
const runId = "a04c23a2-bc83-4c62-9af0-401faef7bd62";
const website = {
  id: websiteId,
  origin: "https://example.com",
  hostname: "example.com",
  verification_status: "unverified",
  created_at: "2026-12-14T12:00:00Z",
};
const run = {
  id: runId,
  website_id: websiteId,
  status: "completed",
  max_pages: 20,
  pages_crawled: 1,
  started_at: "2026-12-14T12:00:00Z",
  finished_at: "2026-12-14T12:01:00Z",
  failure_reason: null,
  created_at: "2026-12-14T12:00:00Z",
};

test.beforeEach(async ({ page }) => {
  let added = false;
  await page.route("**/api/websites", async (route) => {
    if (route.request().method() === "POST") {
      added = true;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(website),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: added ? [website] : [] }),
    });
  });
  await page.route(`**/api/websites/${websiteId}/audits`, async (route) => {
    const body = route.request().method() === "POST" ? run : { items: [] };
    await route.fulfill({
      status: route.request().method() === "POST" ? 202 : 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
  await page.route(`**/api/seo/audits/${runId}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        run,
        pages: [
          {
            id: "2c1f57a4-6b13-407e-8938-cf146cc5af92",
            requested_url: "https://example.com/",
            final_url: "https://example.com/",
            status_code: 200,
            error: null,
            title: null,
            description: "Example site",
            canonical: null,
            robots_directive: null,
            h1_count: 1,
            redirect_count: 0,
            discovered_from: null,
          },
        ],
        findings: [
          {
            id: "bd8a2df6-827c-4c19-89c0-2aa29a1d9cff",
            page_id: null,
            rule_id: "missing_title",
            severity: "medium",
            url: "https://example.com/",
            message: "Page has no title",
            evidence: { observed: null },
          },
        ],
      }),
    });
  });
});

test("adds a website and shows its audit findings without overflow", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Website audits" }),
  ).toBeVisible();
  await expect(page.getByText("0 sites")).toBeVisible();
  await expect(page.getByRole("link", { name: "Articles" })).toHaveCount(0);
  await page.getByRole("textbox", { name: "Website URL" }).fill("example.com");
  await page.getByRole("button", { name: "Add website" }).click();
  await expect(page).toHaveURL(new RegExp(`/websites/${websiteId}$`), {
    timeout: 45_000,
  });
  await page.getByRole("button", { name: "Run audit" }).click();
  await expect(page).toHaveURL(
    new RegExp(`/websites/${websiteId}/audits/${runId}$`),
    { timeout: 45_000 },
  );
  await expect(
    page.getByRole("heading", { name: "Audit results" }),
  ).toBeVisible();
  await page.getByText("Missing page titles").click();
  await expect(page.getByText("Page has no title")).toBeVisible();
  await expect(
    page.getByText(/It has not made changes to the site/),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    ),
  ).toBe(false);
});
