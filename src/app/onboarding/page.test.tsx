import { afterEach, expect, it, vi } from "vitest";
import OnboardingPage from "./page";

const { requireUser, redirect } = vi.hoisted(() => ({
  requireUser: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`Redirect:${path}`);
  }),
}));
vi.mock("@/lib/auth/session", () => ({ requireUser }));
vi.mock("next/navigation", () => ({ redirect }));

afterEach(() => vi.clearAllMocks());

it("authenticates before sending the retired onboarding route to the dashboard", async () => {
  requireUser.mockResolvedValue({ username: "writer_01" });
  await expect(OnboardingPage()).rejects.toThrow("Redirect:/dashboard");
  expect(requireUser).toHaveBeenCalledWith("/onboarding");
});

it("preserves authentication redirects instead of proceeding to the dashboard", async () => {
  requireUser.mockRejectedValue(
    new Error("Redirect:/login?next=%2Fonboarding"),
  );
  await expect(OnboardingPage()).rejects.toThrow(
    "Redirect:/login?next=%2Fonboarding",
  );
  expect(redirect).not.toHaveBeenCalled();
});
