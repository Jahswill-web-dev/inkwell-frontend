"use client";

import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  $isElementNode,
} from "lexical";
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
} from "@lexical/rich-text";
import { $insertList, $removeList, $isListNode } from "@lexical/list";
import { $setBlocksType } from "@lexical/selection";
import {
  Check,
  TextAlignLeft,
  ListBullets,
  ListNumbers,
  CheckSquare,
  Quotes,
} from "@phosphor-icons/react";
import styles from "./block-tools.module.css";

export const BLOCK_TYPES = [
  {
    id: "paragraph",
    label: "Text",
    description: "Plain body text",
    icon: TextAlignLeft,
  },
  { id: "h1", label: "Heading 1", description: "Large heading", glyph: "H1" },
  { id: "h2", label: "Heading 2", description: "Section heading", glyph: "H2" },
  { id: "h3", label: "Heading 3", description: "Small heading", glyph: "H3" },
  {
    id: "bullet",
    label: "Bulleted list",
    description: "A simple list",
    icon: ListBullets,
  },
  {
    id: "number",
    label: "Numbered list",
    description: "A list in order",
    icon: ListNumbers,
  },
  {
    id: "check",
    label: "To-do list",
    description: "Track a task",
    icon: CheckSquare,
  },
  {
    id: "quote",
    label: "Quote",
    description: "Make a thought stand out",
    icon: Quotes,
  },
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number]["id"];

// Call inside an editor update, with the intended selection restored first.
export function $changeBlockType(type: BlockType) {
  if (type === "bullet" || type === "number" || type === "check") {
    $insertList(type);
    return;
  }
  $removeList();
  const selection = $getSelection();
  if ($isRangeSelection(selection))
    $setBlocksType(selection, () =>
      type === "h1" || type === "h2" || type === "h3"
        ? $createHeadingNode(type)
        : type === "quote"
          ? $createQuoteNode()
          : $createParagraphNode(),
    );
}

export function $currentBlockType(selection = $getSelection()): BlockType {
  if (!$isRangeSelection(selection)) return "paragraph";
  let node = selection.anchor.getNode();
  while (node.getParent() && node.getType() !== "root") {
    if ($isListNode(node)) return node.getListType();
    if ($isHeadingNode(node)) {
      const tag = node.getTag();
      return tag === "h1" || tag === "h3" ? tag : "h2";
    }
    if ($isElementNode(node) && node.getType() === "quote") return "quote";
    node = node.getParent()!;
  }
  return "paragraph";
}

export function BlockTypeOptions({
  value,
  onChoose,
  query = "",
  activeIndex,
  onHover,
}: {
  value?: BlockType;
  onChoose: (type: BlockType) => void;
  query?: string;
  activeIndex?: number;
  onHover?: (index: number) => void;
}) {
  const options = filterBlockTypes(query);
  return (
    <div className={styles.options} role="menu" aria-label="Block types">
      {options.map((item, index) => (
        <button
          type="button"
          key={item.id}
          role="menuitemradio"
          aria-checked={value === item.id}
          aria-label={item.label}
          className={`${styles.option} ${activeIndex === index ? styles.active : ""} ${item.id === "bullet" && !query ? styles.listStart : ""}`}
          onMouseEnter={() => onHover?.(index)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChoose(item.id)}
        >
          <span className={styles.icon}>
            {"icon" in item ? <item.icon size={21} /> : item.glyph}
          </span>
          <span className={styles.copy}>
            <span>{item.label}</span>
            <small>{item.description}</small>
          </span>
          {value === item.id && <Check size={18} className={styles.check} />}
        </button>
      ))}
      {!options.length && (
        <p className={styles.empty}>
          No blocks found. Try “list” or “heading”.
        </p>
      )}
    </div>
  );
}

export function filterBlockTypes(query: string) {
  return BLOCK_TYPES.filter((item) =>
    `${item.label} ${item.description}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
}
