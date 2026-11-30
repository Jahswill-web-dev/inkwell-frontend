import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConsultantDashboard, ConsultantNewArticle } from "./consultant-start";
import { consultantRequest } from "@/lib/consultant/client";
import { deleteArticle } from "@/lib/articles/client";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/consultant/client", () => ({ consultantRequest: vi.fn() }));
vi.mock("@/lib/articles/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/articles/client")>()),
  deleteArticle: vi.fn(),
}));
const api = vi.mocked(consultantRequest);
const items = [
  {
    id: "ready",
    title: "Better handoffs",
    status: "in_review",
    updated_at: "2026-11-23T10:00:00Z",
  },
  {
    id: "interview",
    title: "Founder lessons",
    status: "interview_in_progress",
    updated_at: "2026-11-22T10:00:00Z",
  },
  {
    id: "published",
    title: "Past work",
    status: "published",
    updated_at: "2025-11-22T10:00:00Z",
  },
];
beforeEach(() =>
  api.mockImplementation(async (path) =>
    path === "profile" ? { onboarding_complete: true } : { items },
  ),
);
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it.each(["standard", "extended", "in_depth"])(
  "saves the %s length and opens interview preparation",
  async (length) => {
    api.mockImplementation(async (path) => {
      if (path === "profile") return { audience: "Founders" };
      return { id: path === "articles" ? "new-article" : "new-interview" };
    });
    render(<ConsultantNewArticle />);
    await waitFor(() =>
      expect(screen.getByLabelText("Intended reader")).toHaveValue("Founders"),
    );
    const preferences = screen.getByText("Shape the draft").closest("details")!;
    expect(preferences).not.toHaveAttribute("open");
    fireEvent.click(screen.getByText("Shape the draft"));
    expect(screen.getAllByRole("option")).toHaveLength(5);
    fireEvent.change(screen.getByLabelText("Length"), {
      target: { value: length },
    });
    fireEvent.change(screen.getByLabelText("Working title"), {
      target: { value: "Better handoffs" },
    });
    fireEvent.change(screen.getByLabelText("What is it about?"), {
      target: { value: "Why ownership matters" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Continue to interview" }),
    );
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        "/consultant/interviews/new-interview",
      ),
    );
    expect(api).toHaveBeenCalledWith("articles", "POST", {
      title: "Better handoffs",
      description: "Why ownership matters",
      audience: "Founders",
      takeaway: "",
      length,
    });
  },
);

it("retries interview preparation without creating a duplicate article", async () => {
  let attempts = 0;
  api.mockImplementation(async (path) => {
    if (path === "profile") return { audience: "" };
    if (path === "articles") return { id: "saved-article" };
    if (attempts++ === 0) throw new Error("Temporary connection failure");
    return { id: "recovered-interview" };
  });
  render(<ConsultantNewArticle />);
  fireEvent.change(screen.getByLabelText("Working title"), {
    target: { value: "An idea" },
  });
  fireEvent.change(screen.getByLabelText("What is it about?"), {
    target: { value: "My perspective" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Continue to interview" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Your idea is saved",
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Continue to interview" }),
  );
  await waitFor(() =>
    expect(router.push).toHaveBeenCalledWith(
      "/consultant/interviews/recovered-interview",
    ),
  );
  expect(api.mock.calls.filter(([path]) => path === "articles")).toHaveLength(
    1,
  );
});

it("combines title search with status filters and can reset an empty result", async () => {
  render(<ConsultantDashboard />);
  const ready = await screen.findByRole("link", {
    name: "Open article: Better handoffs",
  });
  expect(ready).toHaveAttribute("href", "/consultant/articles/ready");
  fireEvent.click(screen.getByRole("button", { name: "In progress" }));
  expect(
    screen.queryByRole("link", { name: /Better handoffs/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: /Past work/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: /Resume interview: Founder lessons/ }),
  ).toBeVisible();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "  HANDOFFS  " },
  });
  expect(screen.getByText("No matching articles")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Ready to edit" }));
  expect(screen.getByRole("link", { name: /Better handoffs/ })).toBeVisible();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "missing" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(
    screen.getAllByRole("link", { name: /article:|interview:/ }),
  ).toHaveLength(3);
  expect(screen.getByRole("searchbox")).toHaveValue("");
});

it("loads subsequent pages so search includes articles beyond the first page", async () => {
  api.mockImplementation(async (path) => {
    if (path === "profile") return { onboarding_complete: true };
    return {
      items: path.includes("offset=0&")
        ? Array.from({ length: 100 }, (_, index) => ({
            ...items[0],
            id: `first-${index}`,
          }))
        : [{ ...items[0], id: "later", title: "An older idea" }],
    };
  });
  render(<ConsultantDashboard />);
  await screen.findByRole("link", { name: "Open article: An older idea" });
  expect(api).toHaveBeenCalledWith("articles?offset=100&limit=100");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "older" },
  });
  expect(screen.getAllByRole("link", { name: /Open article:/ })).toHaveLength(
    1,
  );
});

it("shows a recoverable load error rather than a never-ending loading state", async () => {
  api.mockRejectedValue(new Error("Unable to connect"));
  render(<ConsultantDashboard />);
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to connect"),
  );
  expect(screen.queryByText("Loading your articles…")).not.toBeInTheDocument();
  expect(screen.getByText(/Refresh the page/)).toBeVisible();
});

it("confirms the selected article before deleting and preserves other articles", async () => {
  const user = userEvent.setup();
  vi.mocked(deleteArticle).mockResolvedValue(undefined);
  render(<ConsultantDashboard />);
  await user.click(
    await screen.findByRole("button", { name: "Delete Better handoffs" }),
  );
  const dialog = screen.getByRole("dialog", { name: "Delete this article?" });
  expect(dialog).toHaveTextContent("“Better handoffs”");
  expect(deleteArticle).not.toHaveBeenCalled();
  await user.click(
    within(dialog).getByRole("button", { name: "Delete article" }),
  );
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
  expect(deleteArticle).toHaveBeenCalledExactlyOnceWith("ready");
  expect(
    screen.queryByRole("link", { name: /Better handoffs/ }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Founder lessons/ })).toBeVisible();
  expect(screen.getByText("Deleted “Better handoffs”.")).toBeInTheDocument();
});

it("keeps focus in the confirmation and supports cancelling without deleting", async () => {
  const user = userEvent.setup();
  render(<ConsultantDashboard />);
  const trigger = await screen.findByRole("button", {
    name: "Delete Better handoffs",
  });
  await user.click(trigger);
  const cancel = screen.getByRole("button", { name: "Cancel" });
  expect(cancel).toHaveFocus();
  await user.tab({ shift: true });
  expect(screen.getByRole("button", { name: "Delete article" })).toHaveFocus();
  await user.tab();
  expect(cancel).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(trigger).toHaveFocus();
  await user.click(trigger);
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(deleteArticle).not.toHaveBeenCalled();
});

it("prevents repeated deletion while pending and allows retry after failure", async () => {
  const user = userEvent.setup();
  let rejectRequest!: (error: Error) => void;
  vi.mocked(deleteArticle)
    .mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectRequest = reject;
        }),
    )
    .mockResolvedValue(undefined);
  render(<ConsultantDashboard />);
  await user.click(
    await screen.findByRole("button", { name: "Delete Better handoffs" }),
  );
  await user.click(screen.getByRole("button", { name: "Delete article" }));
  expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  await user.keyboard("{Escape}");
  expect(screen.getByRole("dialog")).toBeVisible();
  rejectRequest(new Error("offline"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "We couldn’t delete this article. Please try again.",
  );
  expect(
    screen.getByRole("link", { name: /Better handoffs/ }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Delete article" }));
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
  expect(deleteArticle).toHaveBeenCalledTimes(2);
});
