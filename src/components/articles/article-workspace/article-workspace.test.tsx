import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ArticleRequestError } from "@/lib/articles/client";
import { DEFAULT_AUTH_IDENTITY } from "@/lib/auth/identity";
import { ArticleWorkspace } from "./article-workspace";
const { articleMock, deleteMock, pushMock, refreshMock } = vi.hoisted(() => ({
  articleMock: vi.fn(),
  deleteMock: vi.fn(),
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));
vi.mock("@/lib/articles/client", async (original) => ({
  ...(await original<typeof import("@/lib/articles/client")>()),
  getArticle: articleMock,
  deleteArticle: deleteMock,
}));
const article = {
  id: "be5579e3-24fd-4272-a35f-f74740c3887e",
  user_id: "46a42280-6ad8-4bb6-a29c-1604adbf0c31",
  notes: "Useful client context",
  working_title: "Expert-led content",
  target_audience: ["Content leaders"],
  article_goal: "inform_and_inspire" as const,
  workspace_id: "27d377b3-5f98-4a6d-b0d2-89bb8ae03ae7",
  client_id: "1ca4ce18-a546-4c06-bfe6-a0dcd2234430",
  client: {
    id: "1ca4ce18-a546-4c06-bfe6-a0dcd2234430",
    name: "Northstar Labs",
  },
  assignee_id: "46a42280-6ad8-4bb6-a29c-1604adbf0c31",
  assignee: {
    id: "46a42280-6ad8-4bb6-a29c-1604adbf0c31",
    username: "writer_01",
  },
  status: "setup" as const,
  content_type: "thought_leadership" as const,
  due_date: null,
  target_length: "standard" as const,
  interview_method: "client" as const,
  interviewee_name: "Avery Chen",
  interview_instructions: "Ask for examples",
  main_angle: "A clear angle",
  key_message: "A useful message",
  call_to_action: "",
  tone: "Clear and credible",
  seo_keyword: "",
  draft_readiness: false,
  published_at: null,
  created_at: "2026-08-12T12:00:00Z",
  updated_at: "2026-08-12T12:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  articleMock.mockResolvedValue(article);
  deleteMock.mockResolvedValue(undefined);
});
afterEach(cleanup);
it.each(["client", "self", "notes"])(
  "opens a saved %s article without an interview handoff",
  async (interview_method) => {
    articleMock.mockResolvedValue({ ...article, interview_method });
    render(
      <ArticleWorkspace
        articleId={article.id}
        identity={DEFAULT_AUTH_IDENTITY}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: article.working_title }),
    ).toBeVisible();
    expect(screen.getByText(article.notes)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open article brief" }),
    ).toHaveAttribute("href", `/articles/new/brief?articleId=${article.id}`);
    expect(
      screen.queryByRole("link", { name: /interview|sources/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Edit setup/ })).toHaveAttribute(
      "href",
      `/articles/${article.id}/edit`,
    );
  },
);
it("offers retry after a load failure", async () => {
  articleMock.mockRejectedValueOnce(new Error("unavailable"));
  render(
    <ArticleWorkspace
      articleId={article.id}
      identity={DEFAULT_AUTH_IDENTITY}
    />,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Try again" }),
  );
  expect(
    await screen.findByRole("heading", { name: article.working_title }),
  ).toBeVisible();
});
it.each([404, 401])("handles article load status %s", async (status) => {
  articleMock.mockRejectedValueOnce(
    new ArticleRequestError(status, "unavailable", "Unavailable"),
  );
  render(
    <ArticleWorkspace
      articleId={article.id}
      identity={DEFAULT_AUTH_IDENTITY}
    />,
  );
  expect(
    await screen.findByRole("heading", {
      name: status === 404 ? "Article not found" : "Your session expired",
    }),
  ).toBeVisible();
});
it("requires confirmation before deleting an article", async () => {
  render(
    <ArticleWorkspace
      articleId={article.id}
      identity={DEFAULT_AUTH_IDENTITY}
    />,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Delete article" }),
  );
  expect(deleteMock).not.toHaveBeenCalled();
  await userEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Delete article",
    }),
  );
  await waitFor(() => expect(deleteMock).toHaveBeenCalledWith(article.id));
  expect(pushMock).toHaveBeenCalledWith("/dashboard?section=articles");
});
