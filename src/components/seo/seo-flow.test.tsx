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

it("shows only essential checks and hides legacy findings", async () => {
  listWebsites.mockResolvedValue([website]);
  getAudit.mockResolvedValue({
    run: {
      id: "a04c23a2-bc83-4c62-9af0-401faef7bd62",
      website_id: website.id,
      status: "completed",
      ai_status: "disabled",
      max_pages: 20,
      pages_crawled: 1,
      coverage: { checked: 1, known: 32, unchecked: 31 },
      started_at: "2026-12-14T12:00:00Z",
      finished_at: "2026-12-14T12:01:00Z",
      failure_reason: null,
      created_at: "2026-12-14T12:00:00Z",
    },
    checks: [
      {
        id: "ESS-008",
        category: "high",
        name: "Redirect chains and loops",
        status: "review",
        sampled: 1,
        reason: "",
        observations: [
          { url: "https://example.com/old", detail: "Two redirects." },
        ],
      },
      {
        id: "ESS-012",
        category: "indexability",
        name: "Core Web Vitals",
        status: "unavailable",
        sampled: 0,
        reason: "Requires Search Console access.",
        observations: [],
      },
    ],
    pages: [
      {
        id: "bd8a2df6-827c-4c19-89c0-2aa29a1d9cff",
        requested_url: "https://example.com/checked",
        final_url: null,
        status_code: 200,
        error: null,
        title: null,
        description: null,
        canonical: null,
        robots_directive: null,
        h1_count: 0,
        redirect_count: 0,
        discovered_from: null,
      },
    ],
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

  expect(await screen.findByText("Technical SEO essentials")).toBeVisible();
  expect(
    screen.getByText("1 of 32 known pages checked \u00b7 31 not checked"),
  ).toBeVisible();
  expect(screen.getByText("Audit limit 20 pages")).toBeVisible();
  const page = screen.getByText("https://example.com/checked");
  expect(page).not.toBeVisible();
  await userEvent.click(screen.getByText("Pages checked"));
  expect(page).toBeVisible();
  await userEvent.click(page);
  expect(screen.getByText("Canonical")).toBeVisible();
  await userEvent.click(screen.getByText("Pages checked"));
  expect(page).not.toBeVisible();
  expect(screen.queryByText("Missing page titles")).not.toBeInTheDocument();
  expect(screen.queryByText("Page has no title")).not.toBeInTheDocument();
});

it("shows AI fixes separately from observed findings", async () => {
  listWebsites.mockResolvedValue([website]);
  getAudit.mockResolvedValue({
    run: {
      id: "a04c23a2-bc83-4c62-9af0-401faef7bd62",
      website_id: website.id,
      status: "completed",
      ai_status: "completed",
      max_pages: 20,
      pages_crawled: 1,
      started_at: "2026-12-14T12:00:00Z",
      finished_at: "2026-12-14T12:01:00Z",
      failure_reason: null,
      created_at: "2026-12-14T12:00:00Z",
    },
    checks: [
      {
        id: "ESS-008",
        category: "high",
        name: "Redirect chains and loops",
        status: "review",
        sampled: 1,
        reason: "",
        observations: [
          { url: "https://example.com/old", detail: "Two redirects." },
        ],
      },
      {
        id: "ESS-012",
        category: "indexability",
        name: "Core Web Vitals",
        status: "unavailable",
        sampled: 0,
        reason: "Requires Search Console access.",
        observations: [],
      },
    ],
    pages: [],
    findings: [
      {
        id: "bd8a2df6-827c-4c19-89c0-2aa29a1d9cff",
        page_id: null,
        rule_id: "missing_description",
        severity: "low",
        url: "https://example.com/",
        message: "Page has no meta description",
        evidence: { observed: null },
      },
      {
        id: "b661ab1d-7f6d-4614-a96c-21c49116d015",
        page_id: null,
        rule_id: "ai_opportunity",
        severity: "info",
        url: "https://example.com/old",
        message: "Shorten redirects: Redirect directly to the final URL.",
        evidence: {
          check_id: "ESS-008",
          impact: "medium",
          effort: "low",
          confidence: "high",
          observation: "Two redirects.",
          verification: "Check the number of hops.",
        },
      },
      {
        id: "ce9bc2d6-b940-4098-8b2e-f3237a682ef6",
        page_id: null,
        rule_id: "ai_recommendation",
        severity: "low",
        url: "https://example.com/",
        message:
          "Missing meta description: Add a specific description for the home page.",
        evidence: {
          source_rule: "missing_description",
          provider: "openrouter",
        },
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

  expect(
    await screen.findByRole("heading", { name: "AI suggested improvements" }),
  ).toBeVisible();
  expect(
    screen.queryByText("Add a specific description for the home page."),
  ).not.toBeInTheDocument();
  expect(screen.getByText("Based on: Redirect chains and loops")).toBeVisible();
  expect(screen.getByText("Shorten redirects")).toBeVisible();
  screen.getByText("Evidence and verification").click();
  expect(screen.getByText("Check the number of hops.")).toBeVisible();
  await userEvent.click(
    screen.getByRole("button", { name: "Could not verify (1)" }),
  );
  expect(screen.getByText("Requires Search Console access.")).toBeVisible();
  expect(screen.queryByText("ai opportunity")).not.toBeInTheDocument();
  expect(screen.queryByText("ai recommendation")).not.toBeInTheDocument();
});

it("explains when AI suggestions could not be generated", async () => {
  getAudit.mockResolvedValue({
    run: {
      id: "a04c23a2-bc83-4c62-9af0-401faef7bd62",
      website_id: website.id,
      status: "completed",
      ai_status: "failed",
      max_pages: 20,
      pages_crawled: 1,
      started_at: "2026-12-14T12:00:00Z",
      finished_at: "2026-12-14T12:01:00Z",
      failure_reason: null,
      created_at: "2026-12-14T12:00:00Z",
    },
    pages: [],
    findings: [],
  });

  render(
    <AuditReport
      user={user}
      websiteId={website.id}
      runId="a04c23a2-bc83-4c62-9af0-401faef7bd62"
    />,
  );

  expect(
    await screen.findByText(
      "Suggested fixes could not be generated. The checks below are still available.",
    ),
  ).toBeVisible();
});

it("explains when the AI provider requires credits", async () => {
  getAudit.mockResolvedValue({
    run: {
      id: "a04c23a2-bc83-4c62-9af0-401faef7bd62",
      website_id: website.id,
      status: "completed",
      ai_status: "credits_required",
      max_pages: 20,
      pages_crawled: 20,
      started_at: "2026-12-14T12:00:00Z",
      finished_at: "2026-12-14T12:01:00Z",
      failure_reason: null,
      created_at: "2026-12-14T12:00:00Z",
    },
    pages: [],
    findings: [],
  });

  render(
    <AuditReport
      user={user}
      websiteId={website.id}
      runId="a04c23a2-bc83-4c62-9af0-401faef7bd62"
    />,
  );

  expect(
    await screen.findByText(
      "The AI provider needs credits or a higher spending limit to generate fixes. Add credits, then run another audit.",
    ),
  ).toBeVisible();
});
