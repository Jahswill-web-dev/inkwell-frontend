import { expect, test } from "@playwright/test";

test("renders the approved promise and existing conversion routes", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Talk through your ideas.Turn them into articles that sound like you.",
  );
  const label = isMobile ? "Start an article" : "Start my first article";
  const signupLinks = page.getByRole("link", { name: label, exact: true });
  await expect(signupLinks).toHaveCount(3);
  for (const link of await signupLinks.all())
    await expect(link).toHaveAttribute("href", "/signup");
  if (!isMobile)
    await expect(
      page.getByRole("link", { name: "Sign in", exact: true }).first(),
    ).toHaveAttribute("href", "/login?next=%2Fconsultant");
  await page.locator('main a[href="/signup"]').first().click();
  await expect(page).toHaveURL(/\/signup$/);
});

test("navigates to the process and opens FAQ answers", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  if (isMobile)
    await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("navigation", {
      name: isMobile ? "Mobile navigation" : "Primary navigation",
      exact: true,
    })
    .getByRole("link", { name: "How it works" })
    .click();
  await expect(page.locator("#how-it-works")).toBeInViewport();
  const question = page
    .locator("#faq details")
    .filter({ hasText: "How does the voice interview work?" });
  await question.locator("summary").click();
  await expect(question).toHaveAttribute("open", "");
  await expect(
    question.getByText(/you speak your answers using your microphone/),
  ).toBeVisible();
});

test("opens and closes mobile navigation with keyboard focus", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Mobile navigation is only present at narrow widths.");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(
    page
      .getByRole("navigation", { name: "Mobile navigation", exact: true })
      .getByRole("link", { name: "Why Inkwell" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Open navigation" }),
  ).toBeFocused();
  await expect(
    page.getByRole("navigation", { name: "Mobile navigation", exact: true }),
  ).toBeHidden();
});

test("keeps mobile CTAs compact and the page free of overflow", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.locator(
      'section[aria-labelledby="landing-title"] img[src*="voice-orb"]',
    ),
  ).toHaveCount(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 1,
    ),
  ).toBe(false);
  if (isMobile)
    for (const link of await page
      .getByRole("link", { name: "Start an article", exact: true })
      .all()) {
      const rect = await link.boundingBox();
      expect(rect!.height).toBe(44);
      expect(rect!.width).toBeLessThan(190);
    }
  await page.screenshot({
    path: "test-results/landing-" + (isMobile ? "mobile" : "desktop") + ".png",
    fullPage: true,
  });
});
