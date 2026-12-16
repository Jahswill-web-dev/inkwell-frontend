import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { getGrowth, startGrowth, type Growth } from "@/lib/seo/growth";
import { GrowthAgent } from "./agent";

vi.mock("@/lib/seo/growth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/seo/growth")>()),
  getGrowth: vi.fn(),
  startGrowth: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const initial: Growth = {
  enabled: true,
  connected: true,
  research: true,
  run: null,
};
const id = "2a014e38-34dc-4d81-833b-f7fcad39144d";
it("defaults to no paid lookup and shows a cited action", async () => {
  vi.mocked(getGrowth)
    .mockResolvedValueOnce(initial)
    .mockResolvedValueOnce({
      ...initial,
      run: {
        id,
        status: "completed",
        created_at: "2026-12-15T12:00:00Z",
        error: null,
        report: {
          pages: 2,
          signals: 4,
          inspected: 1,
          sources: ["Website crawl"],
          provider: "fake",
          model: "test",
          notes: ["Google unavailable"],
          recommendations: [
            {
              evidence_id: "E1",
              title: "Connect these guides",
              topic: "internal_link",
              source: "Internal links",
              priority: "medium",
              observation: "No direct link.",
              action: "Link to the guide.",
              reason: "Help visitors.",
              verify: "Check the link.",
              pages: ["https://example.com/", "https://example.com/guide"],
            },
          ],
        },
      },
    });
  vi.mocked(startGrowth).mockResolvedValue({ id });
  render(<GrowthAgent websiteId="site" />);
  await userEvent.click(await screen.findByText("Analyze website"));
  expect(startGrowth).toHaveBeenCalledWith(
    "site",
    expect.objectContaining({ auto_research: false, use_search_console: true }),
  );
  expect(await screen.findByText("Connect these guides")).toBeVisible();
  expect(screen.getByText("Google unavailable")).toBeVisible();
  expect(screen.getByRole("link", { name: /To https/ })).toHaveAttribute(
    "href",
    "https://example.com/guide",
  );
  await userEvent.click(screen.getByText(/Why this matters and/));
  expect(screen.getByText("No direct link.")).toBeVisible();
});

it("requests automatic research without a keyword only after explicit selection", async () => {
  vi.mocked(getGrowth).mockResolvedValue(initial);
  vi.mocked(startGrowth).mockResolvedValue({ id });
  render(<GrowthAgent websiteId="site" />);
  await userEvent.click(await screen.findByLabelText(/Include DataForSEO/));
  expect(screen.queryByLabelText("Growth keyword")).not.toBeInTheDocument();
  expect(screen.getByText("Analyze website")).toBeEnabled();
  await userEvent.click(screen.getByText("Analyze website"));
  expect(startGrowth).toHaveBeenLastCalledWith(
    "site",
    expect.objectContaining({ auto_research: true }),
  );
});
