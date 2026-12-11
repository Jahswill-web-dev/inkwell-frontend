import { expect, test } from "@playwright/test";

const articleId = "be5579e3-24fd-4272-a35f-f74740c3887e";
const sectionId = "30000000-0000-4000-8000-000000000001";
const interviewId = "40000000-0000-4000-8000-000000000001";
const token = "a".repeat(48);
const article = {
  id: articleId,
  user_id: "46a42280-6ad8-4bb6-a29c-1604adbf0c31",
  notes: "Existing research and source notes remain available.",
  working_title: "A useful article",
  target_audience: ["Content teams"],
  article_goal: "inform_and_inspire",
  interview_method: "client",
  created_at: "2026-08-12T12:00:00Z",
  updated_at: "2026-08-12T12:00:00Z",
};

test("retired standalone interview pages and proxies return 404", async ({
  request,
}) => {
  const guest = `/api/interviews/${token}`;
  const invitations = `/api/articles/${articleId}/invitations`;
  const sections = `/api/articles/${articleId}/draft/sections/${sectionId}/interviews`;
  const routes = [
    ["GET", `/interview/${token}`],
    ["GET", `/articles/${articleId}/interviews`],
    ["GET", `/articles/${articleId}/writer-interview`],
    ["GET", `/articles/${articleId}/sources`],
    ["GET", guest],
    ["POST", `${guest}/voice/session`],
    ["POST", `${guest}/voice/sessions/${interviewId}`],
    ["POST", `${guest}/realtime`],
    ["POST", `${guest}/transcript`],
    ["POST", `${guest}/transcript/finalize`],
    ["GET", invitations],
    ["POST", invitations],
    ["DELETE", `${invitations}/${interviewId}`],
    ["GET", `${invitations}/${interviewId}/transcript`],
    ["POST", sections],
    ["GET", `${sections}/latest`],
    ["GET", `${sections}/${interviewId}`],
    ["PATCH", `${sections}/${interviewId}/answers`],
    ["POST", `${sections}/${interviewId}/generate`],
  ];
  for (const [method, path] of routes) {
    const response = await request.fetch(path, { method });
    expect(response.status(), `${method} ${path}`).toBe(404);
  }
});

test("an older article keeps its editable source notes without retired requests", async ({
  page,
}) => {
  const retiredRequests: string[] = [];
  page.on("request", (request) => {
    if (
      /\/api\/(?:interviews|articles\/[^/]+\/invitations)/.test(request.url())
    )
      retiredRequests.push(request.url());
  });
  await page.route(`**/api/articles/${articleId}`, (route) =>
    route.fulfill({ json: article }),
  );
  await page.goto(`/articles/${articleId}/edit`);
  await expect(page.getByRole("textbox", { name: "Your notes" })).toHaveValue(
    article.notes,
  );
  await expect(
    page.getByRole("link", { name: /interview|sources/i }),
  ).toHaveCount(0);
  expect(retiredRequests).toEqual([]);
});

test("direct section drafting still requires explicit acceptance", async ({
  page,
}) => {
  const savedDrafts: string[] = [];
  let draft = {
    id: "30000000-0000-4000-8000-000000000000",
    article_id: articleId,
    sections: [
      {
        id: sectionId,
        outline_section_id: null,
        title: "Introduction",
        goal: "Explain the main idea",
        checklist: [],
        editor_state: JSON.stringify({
          root: {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            type: "root",
            version: 1,
          },
        }),
      },
    ],
    created_at: "2026-08-18T12:00:00Z",
    updated_at: "2026-08-18T12:00:00Z",
  };
  await page.route(`**/api/articles/${articleId}`, (route) =>
    route.fulfill({ json: article }),
  );
  await page.route(`**/api/articles/${articleId}/draft`, async (route) => {
    if (route.request().method() === "PATCH") {
      draft = { ...draft, ...route.request().postDataJSON() };
      savedDrafts.push(JSON.stringify(draft));
    }
    await route.fulfill({ json: draft });
  });
  await page.route(
    `**/api/articles/${articleId}/draft/sections/${sectionId}/generate`,
    (route) =>
      route.fulfill({
        json: {
          section_id: sectionId,
          blocks: [
            {
              type: "paragraph",
              text: "A generated opening from source notes.",
            },
          ],
        },
      }),
  );
  await page.goto(`/articles/new/draft?articleId=${articleId}`);
  const editor = page.getByRole("textbox", {
    name: "Introduction draft content",
  });
  await expect(editor).toBeVisible();
  if ((page.viewportSize()?.width ?? 0) <= 800) {
    await page.getByRole("button", { name: "Assistant", exact: true }).click();
  }
  await expect(page.getByRole("radio", { name: /interview/i })).toHaveCount(0);
  await page.getByRole("radio", { name: /Draft this section/ }).check();
  await page
    .getByRole("button", { name: "Draft this section", exact: true })
    .click();
  const proposal = page.getByRole("region", {
    name: "AI draft for Introduction",
  });
  await expect(
    proposal.getByText("A generated opening from source notes."),
  ).toBeVisible();
  expect(
    savedDrafts.some((saved) =>
      saved.includes("A generated opening from source notes."),
    ),
  ).toBe(false);
  await proposal.getByRole("button", { name: "Use this draft" }).click();
  await expect(editor).toContainText("A generated opening from source notes.");
  await expect
    .poll(() =>
      savedDrafts.some((saved) =>
        saved.includes("A generated opening from source notes."),
      ),
    )
    .toBe(true);
});
