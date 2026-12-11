import { expect, test } from "@playwright/test";

const article = {
  id: "be5579e3-24fd-4272-a35f-f74740c3887e",
  user_id: "46a42280-6ad8-4bb6-a29c-1604adbf0c31",
  notes: "These are useful notes for a future article brief.",
  working_title: "A useful working title",
  target_audience: ["Independent", "writers"],
  article_goal: "educate_with_practical_guidance",
  created_at: "2026-08-12T12:00:00Z",
  updated_at: "2026-08-12T12:00:00Z",
};
const workspaceClient = {
  id: "8d9dd792-78d8-4c9a-84bb-67d84c78b62a",
  workspace_id: "675bd099-ae1f-4246-b91e-a49b8077f65c",
  name: "Northstar Labs",
  website: null,
  industry: null,
  brand_profile: null,
  created_at: "2026-09-10T12:00:00Z",
  updated_at: "2026-09-10T12:00:00Z",
};

async function completeEditorialSetup(page: import("@playwright/test").Page) {
  await expect(page.getByRole("combobox", { name: "Client *" })).toBeEnabled();
  await page.getByLabel("New client name *").fill("Northstar Labs");
  await page.getByLabel(/Working title or topic/).fill(article.working_title);
  await page.getByLabel(/Target audience/).fill("Independent content teams");
  await page
    .getByRole("combobox", { name: /Article goal/ })
    .selectOption(article.article_goal);
  await page.getByRole("button", { name: /Continue/ }).click();
  await page
    .getByLabel(/Main angle or hypothesis/)
    .fill("Expert insight makes B2B content more credible.");
  await page
    .getByLabel(/Key message/)
    .fill("A focused interview produces stronger source material.");
  await page.getByRole("button", { name: /Continue/ }).click();
}

async function mockClients(page: import("@playwright/test").Page) {
  await page.route("**/api/clients**", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(workspaceClient),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], total: 0, offset: 0, limit: 100 }),
    });
  });
}

test("creates an article from existing material and continues to the brief", async ({
  page,
}) => {
  await mockClients(page);
  await page.route("**/api/articles", async (route) => {
    const input = route.request().postDataJSON();
    expect(input.interview_method).toBe("notes");
    expect(input.interviewee_name).toBe("");
    expect(input.notes).toContain(article.notes);
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ ...article, ...input }),
    });
  });
  await page.route(`**/api/articles/${article.id}`, (route) =>
    route.fulfill({ json: article }),
  );
  await page.route(`**/api/articles/${article.id}/brief`, (route) =>
    route.fulfill({
      json: {
        id: "ccbfce42-98bf-4f44-b4cf-206cc3661f11",
        article_id: article.id,
        summary: "A brief from source notes",
        core_angle: "A useful angle",
        audience_insights: [],
        tone_and_style: "Clear",
        key_takeaways: [],
        evidence_gaps: [],
        call_to_action: "Read more",
        seo: {
          suggested_titles: [],
          primary_keyword: "notes",
          secondary_keywords: [],
          meta_description: "A source based article",
        },
        model_id: "test",
        prompt_version: "test",
        input_token_count: 10,
        output_token_count: 20,
        generation_duration_ms: 10,
        is_stale: false,
        created_at: "2026-08-12T12:00:00Z",
        updated_at: "2026-08-12T12:00:00Z",
      },
    }),
  );
  await page.goto("/articles/new");
  await completeEditorialSetup(page);
  await page.getByLabel(/Source notes/).fill(article.notes);
  await page.getByRole("button", { name: /Continue/ }).click();
  await page
    .getByRole("button", { name: "Create article & build brief" })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/articles/new/brief\\?articleId=${article.id}$`),
  );
  await expect(
    page.getByRole("heading", { name: "Your article brief" }),
  ).toBeVisible();
});
