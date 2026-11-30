import { expect, it } from "vitest";
import { diffBlocks } from "./revision-diff";
it("shows task completion changes in revision review", () => {
  const before = [
    {
      type: "list",
      listType: "check",
      children: [
        {
          type: "listitem",
          checked: false,
          children: [{ type: "text", text: "Ship it" }],
        },
      ],
    },
  ];
  const after = [
    { ...before[0], children: [{ ...before[0].children[0], checked: true }] },
  ];
  expect(
    diffBlocks(before, after).some((change) => change.kind !== "same"),
  ).toBe(true);
});
