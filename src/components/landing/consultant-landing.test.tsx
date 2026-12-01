import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ConsultantLanding } from "./consultant-landing";

afterEach(cleanup);

describe("consultant landing page", () => {
  it("explains the consultant journey and links to sign-up", () => {
    render(<ConsultantLanding />);

    expect(
      screen.getByRole("heading", {
        name: /Talk through your ideas\.\s*Turn them into articles that sound like you\./,
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Bring an idea, not an outline." }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Talk it through." }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Make the draft yours." }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Before your first conversation." }),
    ).toBeVisible();
    expect(
      screen.getAllByRole("link", { name: /start.*article/i })[0],
    ).toHaveAttribute("href", "/signup");
    expect(
      screen.getAllByRole("link", { name: "How it works" })[0],
    ).toHaveAttribute("href", "#how-it-works");
    expect(screen.getByRole("main")).toHaveTextContent(
      "Inkwell’s AI interviews you by voice",
    );
    expect(screen.getByRole("main")).not.toHaveTextContent(/\btyp(?:e|ing)\b/i);
  });
});
