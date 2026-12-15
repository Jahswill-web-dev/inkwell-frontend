import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { searchTool } from "@/lib/seo/search";
import { SearchTools } from "./search-tools";

vi.mock("@/lib/seo/search", () => ({ searchTool: vi.fn() }));

it("requires a user action for paid research and displays partial results", async () => {
  const api = vi.mocked(searchTool);
  api
    .mockResolvedValueOnce({
      google: true,
      connected: true,
      disconnectable: true,
      research: true,
    })
    .mockResolvedValueOnce({
      property: "sc-domain:example.com",
      start: "2026-10-01",
      end: "2026-10-28",
      rows: [
        {
          query: "website tools",
          page: "https://example.com/",
          clicks: 5,
          impressions: 100,
          ctr: 0.05,
          position: 2,
        },
      ],
    })
    .mockResolvedValueOnce({
      ideas: [{ keyword: "site audits", volume: 350 }],
      organic: null,
    });
  render(<SearchTools websiteId="site" />);
  await userEvent.click(await screen.findByText("Load search data"));
  expect(await screen.findByText("5.0%")).toBeVisible();
  expect(api).toHaveBeenCalledTimes(2);
  await userEvent.type(screen.getByLabelText("Keyword"), "audit");
  await userEvent.click(screen.getByText("Research keyword"));
  expect(api).toHaveBeenLastCalledWith("site", "research", {
    keyword: "audit",
    location: 2840,
    language: "en",
  });
  expect(await screen.findByText(/site audits/)).toBeVisible();
  expect(screen.getByText("Organic results unavailable.")).toBeVisible();
});
