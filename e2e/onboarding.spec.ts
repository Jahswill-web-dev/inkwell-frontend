import { expect, test } from "@playwright/test";

test("redirects the retired writing-goal onboarding route to the dashboard", async ({
  page,
}) => {
  await page.route("**/api/articles?**", (route) =>
    route.fulfill({ json: { items: [], total: 0, offset: 0, limit: 20 } }),
  );
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "What do you want to write?" }),
  ).toHaveCount(0);
});
