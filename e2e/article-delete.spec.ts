import { expect, test } from "@playwright/test";

test("confirms article deletion from My articles", async ({
  page,
}, testInfo) => {
  const id = "be5579e3-24fd-4272-a35f-f74740c3887e";
  let deleted = false;
  await page.route("**/api/consultant/profile", (route) =>
    route.fulfill({ json: { onboarding_complete: true } }),
  );
  await page.route("**/api/consultant/articles?**", (route) =>
    route.fulfill({
      json: {
        items: deleted
          ? []
          : [
              {
                id,
                title: "Why better tools won’t fix broken handoffs",
                status: "in_review",
                updated_at: "2026-11-30T10:00:00Z",
              },
            ],
      },
    }),
  );
  await page.route(`**/api/articles/${id}`, async (route) => {
    expect(route.request().method()).toBe("DELETE");
    deleted = true;
    await route.fulfill({ status: 204 });
  });
  await page.goto("/consultant");
  const trigger = page.getByRole("button", {
    name: "Delete Why better tools won’t fix broken handoffs",
  });
  await expect(trigger).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("article-delete-list.png"),
    fullPage: true,
  });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Delete this article?" });
  await expect(dialog).toContainText(
    "“Why better tools won’t fix broken handoffs”",
  );
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  expect(deleted).toBe(false);
  await page.screenshot({
    path: testInfo.outputPath("article-delete-confirmation.png"),
    fullPage: true,
  });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(trigger).toBeFocused();
  expect(deleted).toBe(false);
  await trigger.click();
  await dialog.getByRole("button", { name: "Delete article" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText("Your first article starts with a conversation."),
  ).toBeVisible();
  expect(deleted).toBe(true);
  await page.reload();
  await expect(trigger).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
