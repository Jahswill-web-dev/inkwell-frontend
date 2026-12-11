import { expect, it } from "vitest";
import { articleSchema, type Article } from "./article";
import { toArticleWorkspaceViewModel } from "./article-workspace";
const article: Article = articleSchema.parse({
  id: "be5579e3-24fd-4272-a35f-f74740c3887e",
  user_id: "46a42280-6ad8-4bb6-a29c-1604adbf0c31",
  notes: "Useful source notes",
  working_title: "A useful article",
  target_audience: ["Content leaders"],
  article_goal: "inform_and_inspire",
  created_at: "2026-08-12T12:00:00Z",
  updated_at: "2026-08-12T12:00:00Z",
});

it("keeps persisted notes and article identity available", () => {
  const workspace = toArticleWorkspaceViewModel(article, "writer");
  expect(workspace.article).toBe(article);
  expect(workspace.sourceSummary).toContain("characters of setup context");
});
