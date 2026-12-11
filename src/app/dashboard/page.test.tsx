import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import DashboardPage from "./page";

const { requireUser } = vi.hoisted(() => ({
  requireUser: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ requireUser }));
vi.mock("@/components/dashboard/dashboard-home", () => ({
  DashboardHome: () => <div>Workspace dashboard</div>,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const user = {
  id: "46a42280-6ad8-4bb6-a29c-1604adbf0c31",
  email: "writer@example.com",
  username: "writer_01",
  created_at: "2026-11-26T12:00:00Z",
  updated_at: "2026-11-26T12:00:00Z",
};

it("opens the dashboard for an authenticated account without an experience preference", async () => {
  requireUser.mockResolvedValue(user);
  render(await DashboardPage());
  expect(screen.getByText("Workspace dashboard")).toBeVisible();
  expect(requireUser).toHaveBeenCalledWith("/dashboard");
});

it("preserves the session guard before rendering the dashboard", async () => {
  requireUser.mockRejectedValue(new Error("Redirect:/login"));
  await expect(DashboardPage()).rejects.toThrow("Redirect:/login");
});
