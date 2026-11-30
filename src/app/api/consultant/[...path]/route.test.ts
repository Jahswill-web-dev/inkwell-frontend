import { beforeEach, expect, it, vi } from "vitest";

const { request, token } = vi.hoisted(() => ({
  request: vi.fn(),
  token: vi.fn(),
}));
vi.mock("@/lib/articles/server", async (original) => ({
  ...(await original<typeof import("@/lib/articles/server")>()),
  getArticleToken: token,
  articleBackendClient: () => ({ request }),
}));
import { DELETE, POST } from "./route";

beforeEach(() => {
  token.mockResolvedValue("session");
  request
    .mockReset()
    .mockResolvedValue({ status: 200, data: { rejected: true } });
});

it("forwards proposal rejection to the backend with DELETE", async () => {
  const response = await DELETE(
    new Request("http://local/api/consultant/articles/a/revisions/r", {
      method: "DELETE",
    }),
    {
      params: Promise.resolve({ path: ["articles", "a", "revisions", "r"] }),
    },
  );
  expect(response.status).toBe(200);
  expect(request).toHaveBeenCalledWith(
    expect.objectContaining({
      method: "DELETE",
      url: "/api/v1/consultant/articles/a/revisions/r",
      data: undefined,
    }),
  );
});

it("preserves version headers for approval and selection requests", async () => {
  await POST(
    new Request("http://local/api/consultant/articles/a/selection-requests", {
      method: "POST",
      headers: {
        "If-Unmodified-Since": "2026-11-28T12:00:00Z",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        instruction: "Make this clearer",
        mode: "edit",
        targets: [],
      }),
    }),
    {
      params: Promise.resolve({
        path: ["articles", "a", "selection-requests"],
      }),
    },
  );
  expect(request).toHaveBeenCalledWith(
    expect.objectContaining({
      headers: expect.objectContaining({
        "If-Unmodified-Since": "2026-11-28T12:00:00Z",
      }),
    }),
  );
});
