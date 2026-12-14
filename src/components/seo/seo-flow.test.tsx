import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuditReport } from "./audit-report";
import { WebsiteDashboard } from "./website-dashboard";

const { push, addWebsite, listWebsites, getAudit } = vi.hoisted(() => ({
  push: vi.fn(),
  addWebsite: vi.fn(),
  listWebsites: vi.fn(),
  getAudit: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/seo/client", () => ({
  addWebsite,
  listWebsites,
  getAudit,
}));
vi.mock("./site-shell", () => ({
  SiteShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

const user = { username: "writer", initials: "WR" };
const website = {
  id: "9d10854c-5fd5-49c0-abcc-62f3f556a832",
  origin: "https://example.com",
  hostname: "example.com",
  verification_status: "unverified",
  created_at: "2026-12-14T12:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  listWebsites.mockResolvedValue([]);
});
afterEach(cleanup);

it("adds a website and opens its overview", async () => {
  addWebsite.mockResolvedValue(website);
  render(<WebsiteDashboard user={user} />);

  await userEvent.type(
    screen.getByRole("textbox", { name: "Website URL" }),
    "example.com",
  );
  await userEvent.click(screen.getByRole("button", { name: "Add website" }));

  await waitFor(() => expect(addWebsite).toHaveBeenCalledWith("example.com"));
  expect(push).toHaveBeenCalledWith(`/websites/${website.id}`);
  expect(
    screen.getByText(
      "An audit reads public pages only. It won’t change your site.",
    ),
  ).toBeVisible();
});

it("shows a saved audit finding with its observed evidence", async () => {
  listWebsites.mockResolvedValue([website]);
  getAudit.mockResolvedValue({
    run: {
      id: "a04c23a2-bc83-4c62-9af0-401faef7bd62",
      website_id: website.id,
      status: "completed",
      max_pages: 20,
      pages_crawled: 1,
      started_at: "2026-12-14T12:00:00Z",
      finished_at: "2026-12-14T12:01:00Z",
      failure_reason: null,
      created_at: "2026-12-14T12:00:00Z",
    },
    pages: [],
    findings: [
      {
        id: "bd8a2df6-827c-4c19-89c0-2aa29a1d9cff",
        page_id: null,
        rule_id: "missing_title",
        severity: "medium",
        url: "https://example.com/",
        message: "Page has no title",
        evidence: { observed: null },
      },
    ],
  });
  render(
    <AuditReport
      user={user}
      websiteId={website.id}
      runId="a04c23a2-bc83-4c62-9af0-401faef7bd62"
    />,
  );

  expect(await screen.findByText("Missing page titles")).toBeVisible();
  await userEvent.click(screen.getByText("Missing page titles"));
  expect(screen.getByText("Page has no title")).toBeVisible();
  expect(
    screen.getByRole("link", { name: "https://example.com/ ↗" }),
  ).toBeVisible();
  expect(
    screen.getByText(
      "This audit reports observations from public pages. It has not made changes to the site or confirmed search engine indexing.",
    ),
  ).toBeVisible();
});
