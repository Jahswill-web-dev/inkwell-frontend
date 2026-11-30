import { expect, test, type Page } from "@playwright/test";

const articleId = "46a42280-6ad8-4bb6-a29c-1604adbf0c31";
const sectionId = "46a42280-6ad8-4bb6-a29c-1604adbf0c33";
const original =
  "Most founders or builders, when they start building a product, focus more on the solution than the problem they intend to solve. They become obsessed with the software, the tech stack, how it is going to look, and how it is going to work. The problem is that this way of thinking can lead them to build products that people do not actually need or use.";

function section(id: string, title: string, text: string) {
  return {
    id,
    title,
    outline_section_id: null,
    goal: "Explain the problem",
    checklist: [],
    editor_state: JSON.stringify({
      root: {
        type: "root",
        version: 1,
        direction: "ltr",
        format: "",
        indent: 0,
        children: [
          {
            type: "anchored-paragraph",
            paragraphId: `p-${id}`,
            version: 1,
            direction: "ltr",
            format: "",
            indent: 0,
            children: [
              {
                type: "text",
                version: 1,
                text,
                format: 0,
                detail: 0,
                mode: "normal",
                style: "",
              },
            ],
          },
        ],
      },
    }),
  };
}

async function select(page: Page, start: number, end: number, lastSection = 0) {
  await page
    .locator('[contenteditable="true"]')
    .first()
    .evaluate(
      (root, args) => {
        function point(element: Element, offset: number): [Node, number] {
          const walker = document.createTreeWalker(
            element,
            NodeFilter.SHOW_TEXT,
          );
          let text: Node | null;
          while ((text = walker.nextNode())) {
            if (offset <= (text.textContent?.length ?? 0))
              return [text, offset];
            offset -= text.textContent?.length ?? 0;
          }
          throw new Error("Selection offset outside editor");
        }
        const endRoot = document.querySelectorAll('[contenteditable="true"]')[
          args.lastSection
        ];
        const [left, leftOffset] = point(root, args.start);
        const [right, rightOffset] = point(endRoot, args.end);
        const range = document.createRange();
        range.setStart(left, leftOffset);
        range.setEnd(right, rightOffset);
        const selection = window.getSelection()!;
        selection.removeAllRanges();
        selection.addRange(range);
        const bounds = range.getBoundingClientRect();
        if (bounds.top < 60 || bounds.bottom > window.innerHeight - 80)
          window.scrollBy(0, bounds.top - 150);
        document.dispatchEvent(new Event("selectionchange"));
      },
      { start, end, lastSection },
    );
  await expect(
    page.getByRole("toolbar", { name: "Selected text tools" }),
  ).toBeVisible();
}

test.beforeEach(async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  if (!isMobile) await page.setViewportSize({ width: 1350, height: 900 });
  let sections = [
    section(sectionId, "Opening", original),
    section(
      "46a42280-6ad8-4bb6-a29c-1604adbf0c34",
      "Start with the problem",
      "Before you build, understand who needs help and what they are trying to achieve.",
    ),
  ];
  await page.route("**/api/consultant/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/profile"))
      return route.fulfill({
        json: {
          display_name: "Jo",
          specialty: "Product",
          audience: "Founders",
          onboarding_complete: true,
        },
      });
    if (path.endsWith("/availability"))
      return route.fulfill({ json: { enabled: true } });
    if (path.endsWith("/selection-requests")) {
      const body = route.request().postDataJSON();
      return route.fulfill({
        json: {
          mode: body.mode,
          text:
            body.mode === "ask"
              ? "The passage describes focusing on a solution before understanding the problem."
              : "Start with the problem people need to solve.",
          target_version: "2026-11-28T12:00:00+00:00",
        },
      });
    }
    if (path.endsWith("/draft") && route.request().method() === "PUT") {
      sections = route.request().postDataJSON().sections;
      return route.fulfill({ json: { saved: true } });
    }
    return route.fulfill({
      json: {
        id: articleId,
        title: "How to build product that people use.",
        description: "Start with the problem",
        status: "ready_to_publish",
        interviews: [],
        sections,
        revisions: [],
        findings: [],
        open_finding_count: 0,
        draft_updated_at: "2026-11-28T12:00:00+00:00",
        job: null,
      },
    });
  });
  await page.goto(`/consultant/articles/${articleId}`, {
    waitUntil: "domcontentloaded",
  });
  await expect(
    page.getByRole("heading", {
      name: "How to build product that people use.",
    }),
  ).toBeVisible({ timeout: 60_000 });
});

test("selection formatting, links, headings and colors survive saving and reloading", async ({
  page,
}) => {
  await select(page, 0, 13);
  await page.getByRole("button", { name: "Bold", exact: true }).click();
  await expect(
    page.locator('[contenteditable="true"]').first().locator("strong, b"),
  ).toHaveText("Most founders");
  await select(page, 0, 13);
  await page.getByRole("button", { name: "Add or edit link" }).click();
  await page
    .getByRole("textbox", { name: "URL" })
    .fill("https://example.com/founders");
  await page.getByRole("button", { name: "Apply link" }).click();
  await expect(page.locator('[contenteditable="true"] a')).toHaveAttribute(
    "href",
    "https://example.com/founders",
  );
  await select(page, 0, 13);
  await page.getByRole("button", { name: "Underline", exact: true }).click();
  await select(page, 0, 13);
  await page
    .getByRole("button", { name: "More formatting", exact: true })
    .click();
  await page.getByLabel("Text color", { exact: true }).evaluate((input) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, "#c81745");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(page.locator('[contenteditable="true"] a')).toContainText(
    "Most founders",
  );
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/ }),
  ).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(
    0,
  );
  await page.reload();
  await expect(page.locator('[contenteditable="true"] a')).toHaveAttribute(
    "href",
    "https://example.com/founders",
  );
  await expect(
    page.locator('[contenteditable="true"] a').locator("[style]"),
  ).toHaveCSS("color", "rgb(200, 23, 69)");
  await select(page, 0, 13);
  await page
    .getByRole("button", { name: "More formatting", exact: true })
    .click();
  await page
    .getByRole("menuitemradio", { name: "Heading 2", exact: true })
    .click();
  await expect(page.locator('[contenteditable="true"] h2')).toContainText(
    "Most founders",
  );
});

test("AI edits replace only the selected passage and remain undoable", async ({
  page,
}, info) => {
  const start = original.indexOf("focus more");
  const end = original.indexOf(" They become");
  await select(page, start, end);
  const selectedBox = await page.evaluate(() => {
    const rect = window.getSelection()!.getRangeAt(0).getBoundingClientRect();
    return {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      right: rect.right,
    };
  });
  await page.screenshot({
    path: `design-evidence/selection-editor/implemented-selection-${info.project.name}.png`,
    fullPage: true,
  });
  await page
    .getByRole("toolbar")
    .getByRole("button", { name: "Ask AI" })
    .click();
  await page
    .getByRole("textbox", { name: "Request about selected text" })
    .fill("Make this clearer and more concise.");
  if (info.project.name === "chromium") {
    const popup = await page
      .getByRole("dialog", { name: "Ask AI about selected text" })
      .boundingBox();
    expect(
      popup!.y >= selectedBox.bottom ||
        popup!.y + popup!.height <= selectedBox.top ||
        popup!.x >= selectedBox.right ||
        popup!.x + popup!.width <= selectedBox.left,
    ).toBe(true);
  }
  await page.screenshot({
    path: `design-evidence/selection-editor/implemented-request-${info.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Send selection request" }).click();
  await expect(
    page.getByRole("dialog", { name: "Ask AI about selected text" }),
  ).toContainText("Start with the problem people need to solve.");
  await page.screenshot({
    path: `design-evidence/selection-editor/implemented-suggestion-${info.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Replace selection" }).click();
  const editor = page.locator('[contenteditable="true"]').first();
  await expect(editor).toHaveText(
    original.slice(0, start) +
      "Start with the problem people need to solve." +
      original.slice(end),
  );
  await editor.focus();
  await page.keyboard.press("Control+z");
  await expect(editor).toHaveText(original);
});

test("questions and discarded suggestions leave the article unchanged", async ({
  page,
}) => {
  await select(page, 0, 13);
  await page
    .getByRole("toolbar")
    .getByRole("button", { name: "Ask AI" })
    .click();
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Request about selected text" })
    .fill("What does this passage mean?");
  await page.getByRole("button", { name: "Send selection request" }).click();
  await expect(page.getByRole("dialog")).toContainText("The passage describes");
  await expect(
    page.getByRole("button", { name: "Replace selection" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
    original,
  );
  await select(page, 0, 13);
  await page
    .getByRole("toolbar")
    .getByRole("button", { name: "Ask AI" })
    .click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Request about selected text" })
    .fill("Make this clearer");
  await page.getByRole("button", { name: "Send selection request" }).click();
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
    original,
  );
});

test("a selection spanning sections is sent with exact boundaries", async ({
  page,
}) => {
  await select(page, original.length - 20, 12, 1);
  await page
    .getByRole("toolbar")
    .getByRole("button", { name: "Ask AI" })
    .click();
  await page
    .getByRole("textbox", { name: "Request about selected text" })
    .fill("Connect these ideas more clearly");
  const sent = page.waitForRequest("**/selection-requests");
  await page.getByRole("button", { name: "Send selection request" }).click();
  const request = await sent;
  expect(request.postDataJSON().targets).toHaveLength(2);
  await page.getByRole("button", { name: "Replace selection" }).click();
  await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
    original.slice(0, original.length - 20) +
      "Start with the problem people need to solve.",
  );
  await expect(page.locator('[contenteditable="true"]').nth(1)).toHaveText(
    "Before you build, understand who needs help and what they are trying to achieve.".slice(
      12,
    ),
  );
});

test("a failed selection approval preserves the original and can be discarded", async ({
  page,
}) => {
  await page.route("**/api/consultant/articles/*/draft", (route) =>
    route.fulfill({
      status: 409,
      json: {
        error: {
          code: "draft_conflict",
          message: "The draft changed. Please try again.",
        },
      },
    }),
  );
  await select(page, 0, 13);
  await page
    .getByRole("toolbar")
    .getByRole("button", { name: "Ask AI" })
    .click();
  await page
    .getByRole("textbox", { name: "Request about selected text" })
    .fill("Make this clearer");
  await page.getByRole("button", { name: "Send selection request" }).click();
  await page.getByRole("button", { name: "Replace selection" }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Ask AI about selected text" })
      .getByRole("alert"),
  ).toContainText("The draft changed");
  await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
    original,
  );
  await expect(
    page.getByRole("button", { name: "Replace selection" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
    original,
  );
});

test("all block types render, list markers and checkboxes work, and blocks persist", async ({
  page,
}) => {
  const editor = page.locator('[contenteditable="true"]').first();
  for (const [label, selector] of [
    ["Heading 1", "h1"],
    ["Heading 2", "h2"],
    ["Heading 3", "h3"],
    ["Quote", "blockquote"],
    ["Bulleted list", "ul:not([__lexicallisttype=check])"],
    ["Numbered list", "ol"],
    ["To-do list", "li[role=checkbox]"],
    ["Text", "p"],
  ]) {
    await select(page, 0, 13);
    await page.getByRole("button", { name: "Turn into", exact: true }).click();
    if (label === "Heading 1")
      await page.screenshot({
        path: "design-evidence/selection-editor/notion-block-menu.png",
      });
    await page.getByRole("menuitemradio", { name: label, exact: true }).click();
    await expect(editor.locator(selector)).toContainText("Most founders");
    await expect(editor).toHaveText(original);
    if (label === "Bulleted list")
      await expect(editor.locator("ul")).toHaveCSS("list-style-type", "disc");
    if (label === "Numbered list")
      await expect(editor.locator("ol")).toHaveCSS(
        "list-style-type",
        "decimal",
      );
    if (label === "To-do list") {
      const item = editor.getByRole("checkbox");
      await expect(item).toHaveAttribute("aria-checked", "false");
      await page.screenshot({
        path: "design-evidence/selection-editor/checklist-before-click.png",
      });
      await item.click({ position: { x: 9, y: 16 } });
      await expect(item).toHaveAttribute("aria-checked", "true");
      await expect(
        page.getByRole("status").filter({ hasText: /^Saved$/ }),
      ).toBeVisible({ timeout: 5000 });
      await page.reload();
      await expect(
        page.locator('[contenteditable="true"]').first().getByRole("checkbox"),
      ).toHaveAttribute("aria-checked", "true");
    }
  }
});

test("slash commands filter, navigate, insert, and dismiss without losing text", async ({
  page,
}) => {
  const editor = page.locator('[contenteditable="true"]').first();
  await editor.click();
  await page.keyboard.press("Control+End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("/list");
  const menu = page.getByRole("dialog", { name: "Slash commands" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitemradio")).toHaveCount(3);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.keyboard.type("A numbered step");
  await expect(editor.locator("ol li")).toHaveText("A numbered step");
  await expect(editor).not.toContainText("/list");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Second step");
  await expect(editor.locator("ol li")).toHaveCount(2);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("/heading");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(editor).toContainText("/heading");
});

test("inline styles and clear formatting affect only selected text", async ({
  page,
}) => {
  const editor = page.locator('[contenteditable="true"]').first();
  for (const label of [
    "Bold",
    "Italic",
    "Underline",
    "Strikethrough",
    "Inline code",
  ]) {
    await select(page, 0, 13);
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(editor).toHaveText(original);
  }
  await expect(editor.locator("code")).toHaveText("Most founders");
  await select(page, 0, 13);
  await page.getByRole("button", { name: "Turn into", exact: true }).click();
  await page
    .getByRole("button", { name: "Clear formatting", exact: true })
    .click();
  await expect(editor.locator("strong, em, code")).toHaveCount(0);
  await expect(editor).toHaveText(original);
});

test("block controls add, duplicate, move, and drag blocks", async ({
  page,
}) => {
  const editor = page.locator('[contenteditable="true"]').first();
  await editor.locator("p").first().hover();
  const section = page.locator("section[data-section-id]").first();
  await section.getByRole("button", { name: "Add block", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Block actions" })
    .getByRole("menuitemradio", { name: "Heading 2", exact: true })
    .click();
  await page.keyboard.type("A new section");
  await expect(editor.locator("h2")).toHaveText("A new section");
  await editor.locator("h2").hover();
  await section
    .getByRole("button", { name: "Block actions", exact: true })
    .click();
  await page.getByRole("button", { name: "Duplicate", exact: true }).click();
  await expect(editor.locator("h2")).toHaveCount(2);
  await editor.locator("h2").last().hover();
  await section
    .getByRole("button", { name: "Block actions", exact: true })
    .click();
  await page.getByRole("button", { name: "Move up", exact: true }).click();
  await expect(editor).toHaveText(original + "A new sectionA new section");
  await editor.locator("h2").first().hover();
  await section
    .getByRole("button", { name: "Block actions", exact: true })
    .click();
  await page.getByRole("button", { name: "Move up", exact: true }).click();
  await expect(editor.locator(":scope > :first-child")).toHaveText(
    "A new section",
  );
  await editor.locator("h2").first().hover();
  const handle = section.getByRole("button", {
    name: "Block actions",
    exact: true,
  });
  const from = await handle.boundingBox();
  const target = await editor.locator("p").boundingBox();
  expect(from).toBeTruthy();
  expect(target).toBeTruthy();
  await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
  await page.mouse.down();
  await page.mouse.move(target!.x + 60, target!.y + target!.height - 2, {
    steps: 15,
  });
  await page.mouse.up();
  await expect(editor.locator(":scope > :first-child")).toHaveText(original);
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/ }),
  ).toBeVisible({ timeout: 5000 });
  await page.reload();
  await expect(
    page.locator('[contenteditable="true"]').first().locator("h2"),
  ).toHaveCount(2);
});

test("Markdown block prefixes and nested list indentation work", async ({
  page,
}) => {
  for (const [prefix, selector] of [
    ["#", "h1"],
    ["##", "h2"],
    ["###", "h3"],
    [">", "blockquote"],
    ["-", "ul li"],
    ["1.", "ol li"],
    ["[]", "li[role=checkbox]"],
  ]) {
    const editor = page.locator('[contenteditable="true"]').first();
    await editor.focus();
    await editor.evaluate((root) => {
      const range = document.createRange();
      range.selectNodeContents(root);
      range.collapse(false);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event("selectionchange"));
    });
    await page.keyboard.press("Enter");
    await page.keyboard.type(prefix + " A new block");
    await expect(editor.locator(selector).last()).toHaveText("A new block");
    if (prefix === "-") {
      await page.keyboard.press("Enter");
      await page.keyboard.type("Nested item");
      await page.keyboard.press("Tab");
      await expect(editor.locator("ul ul li")).toHaveText("Nested item");
      await page.keyboard.press("Shift+Tab");
      await expect(editor.locator("ul ul")).toHaveCount(0);
    }
    await page.reload();
    await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
      original,
    );
  }
});

test("highlight color and link removal preserve the selected text", async ({
  page,
}) => {
  const editor = page.locator('[contenteditable="true"]').first();
  await select(page, 0, 13);
  await page.getByRole("button", { name: "Turn into", exact: true }).click();
  await page
    .getByRole("button", { name: "Highlight selection", exact: true })
    .click();
  await expect(editor.locator('[style*="background-color"]')).toHaveCSS(
    "background-color",
    "rgb(255, 241, 168)",
  );
  await select(page, 0, 13);
  await page.getByRole("button", { name: "Add or edit link" }).click();
  await page.getByRole("textbox", { name: "URL" }).fill("https://example.com");
  await page.getByRole("button", { name: "Apply link" }).click();
  await expect(editor.locator("a")).toHaveCount(1);
  await select(page, 0, 13);
  await page.getByRole("button", { name: "Add or edit link" }).click();
  await page.getByRole("button", { name: "Remove link" }).click();
  await expect(editor.locator("a")).toHaveCount(0);
  await expect(editor).toHaveText(original);
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/ }),
  ).toBeVisible({ timeout: 5000 });
  await page.reload();
  await expect(
    page
      .locator('[contenteditable="true"]')
      .first()
      .locator('[style*="background-color"]'),
  ).toHaveCSS("background-color", "rgb(255, 241, 168)");
});

test("body edits autosave and survive reload without pressing Save", async ({
  page,
}) => {
  const editor = page.locator('[contenteditable="true"]').first();
  await editor.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("This passage is saved automatically.");
  await expect(editor).toHaveText("This passage is saved automatically.");
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save changes", exact: true }),
  ).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
    "This passage is saved automatically.",
  );
});

test("failed autosave keeps text and can be retried", async ({ page }) => {
  let failed = false;
  await page.route("**/api/consultant/articles/*/draft", (route) => {
    if (!failed && route.request().method() === "PUT") {
      failed = true;
      return route.fulfill({
        status: 503,
        json: { error: { message: "Temporarily offline." } },
      });
    }
    return route.fallback();
  });
  await page.locator('[contenteditable="true"]').first().click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Keep this draft through a save failure.");
  await expect(page.getByRole("alert")).toContainText("Temporarily offline.");
  await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
    "Keep this draft through a save failure.",
  );
  await page.getByRole("button", { name: "Retry save" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/ }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator('[contenteditable="true"]').first()).toHaveText(
    "Keep this draft through a save failure.",
  );
});
