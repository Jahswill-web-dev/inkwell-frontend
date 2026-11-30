"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { DraggableBlockPlugin_EXPERIMENTAL } from "@lexical/react/LexicalDraggableBlockPlugin";
import {
  $parseSerializedNode,
  $createParagraphNode,
  $getSelection,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  COMMAND_PRIORITY_HIGH,
  KEY_DOWN_COMMAND,
  KEY_TAB_COMMAND,
  type RangeSelection,
} from "lexical";
import { $isListItemNode } from "@lexical/list";
import { DotsSixVertical, Plus } from "@phosphor-icons/react";
import {
  $changeBlockType,
  BlockTypeOptions,
  filterBlockTypes,
  type BlockType,
} from "./block-types";
import styles from "./block-tools.module.css";

type Menu = {
  top: number;
  left: number;
  query: string;
  range: RangeSelection;
  slash: boolean;
};

export function BlockEditorPlugin() {
  const [editor] = useLexicalComposerContext();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [active, setActive] = useState(0);
  const menuState = useRef<Menu | null>(null);
  const activeState = useRef(0);
  const handle = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const block = useRef<HTMLElement | null>(null);
  const dismissed = useRef<string | null>(null);
  useLayoutEffect(() => {
    menuState.current = menu;
    activeState.current = active;
  }, [menu, active]);

  useEffect(
    () =>
      editor.registerRootListener((root) =>
        setAnchor(root?.parentElement ?? null),
      ),
    [editor],
  );
  const position = (rect: DOMRect) => ({
    left: Math.max(12, Math.min(rect.left, window.innerWidth - 310)),
    top: rect.bottom + 8,
  });

  const choose = useCallback(
    (type: BlockType) => {
      const current = menuState.current;
      if (!current) return;
      editor.update(
        () => {
          $setSelection(current.range.clone());
          const selection = $getSelection();
          if ($isRangeSelection(selection) && current.slash) {
            const node = selection.anchor.getNode();
            selection.anchor.set(node.getKey(), 0, "text");
            selection.removeText();
          }
          $changeBlockType(type);
        },
        { discrete: true, tag: "history-push" },
      );
      menuState.current = null;
      setMenu(null);
      editor.focus();
    },
    [editor],
  );

  useEffect(
    () =>
      editor.registerUpdateListener(
        ({ editorState, dirtyElements, dirtyLeaves }) => {
          editorState.read(() => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
              setMenu(null);
              return;
            }
            const node = selection.anchor.getNode();
            const prefix = $isTextNode(node)
              ? node.getTextContent().slice(0, selection.anchor.offset)
              : "";
            const match =
              !node.getPreviousSibling() && /^\/([a-z0-9 -]*)$/i.exec(prefix);
            if (!match) {
              dismissed.current = null;
              if (menuState.current?.slash) setMenu(null);
              return;
            }
            if (
              !dirtyElements.size &&
              !dirtyLeaves.size &&
              dismissed.current === prefix
            )
              return;
            if (dismissed.current === prefix) return;
            const native = window.getSelection();
            const rect = native?.rangeCount
              ? native.getRangeAt(0).getBoundingClientRect()
              : null;
            if (!rect) return;
            const query = match[1];
            if (menuState.current?.query !== query) setActive(0);
            setMenu({
              ...position(rect),
              query,
              range: selection.clone(),
              slash: true,
            });
          });
        },
      ),
    [editor],
  );

  useEffect(
    () =>
      editor.registerCommand(
        KEY_TAB_COMMAND,
        (event) => {
          const selection = $getSelection();
          if (!$isRangeSelection(selection)) return false;
          let node = selection.anchor.getNode();
          while (node.getParent() && !$isListItemNode(node))
            node = node.getParent()!;
          if (!$isListItemNode(node)) return false;
          event.preventDefault();
          const indent = node.getIndent();
          if (!event.shiftKey && !node.getPreviousSibling()) return true;
          node.setIndent(
            Math.max(0, Math.min(6, indent + (event.shiftKey ? -1 : 1))),
          );
          return true;
        },
        COMMAND_PRIORITY_HIGH,
      ),
    [editor],
  );

  useEffect(
    () =>
      editor.registerCommand(
        KEY_DOWN_COMMAND,
        (event) => {
          const current = menuState.current;
          if (event.isComposing) return false;
          if (!current && event.key === " ") {
            const selection = $getSelection();
            if ($isRangeSelection(selection) && selection.isCollapsed()) {
              const node = selection.anchor.getNode();
              const prefix =
                $isTextNode(node) && !node.getPreviousSibling()
                  ? node.getTextContent().slice(0, selection.anchor.offset)
                  : "";
              const shortcuts: Record<string, BlockType> = {
                "#": "h1",
                "##": "h2",
                "###": "h3",
                ">": "quote",
                "-": "bullet",
                "*": "bullet",
                "1.": "number",
                "[]": "check",
                "[ ]": "check",
              };
              const type = shortcuts[prefix];
              if (type) {
                event.preventDefault();
                selection.anchor.set(node.getKey(), 0, "text");
                selection.removeText();
                $changeBlockType(type);
                return true;
              }
            }
          }
          if (!current) return false;
          const options = filterBlockTypes(current.query);
          if (event.key === "Escape") {
            event.preventDefault();
            dismissed.current = `/${current.query}`;
            menuState.current = null;
            setMenu(null);
            return true;
          }
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setActive((value) =>
              options.length
                ? (value +
                    (event.key === "ArrowDown" ? 1 : -1) +
                    options.length) %
                  options.length
                : 0,
            );
            return true;
          }
          if (event.key === "Enter" && options.length) {
            event.preventDefault();
            choose(options[activeState.current % options.length].id);
            return true;
          }
          return false;
        },
        COMMAND_PRIORITY_HIGH,
      ),
    [editor, choose],
  );

  useEffect(() => {
    if (!menu) return;
    const close = (event: PointerEvent) => {
      if (
        popover.current?.contains(event.target as Node) ||
        handle.current?.contains(event.target as Node)
      )
        return;
      dismissed.current = `/${menu.query}`;
      setMenu(null);
    };
    const reposition = (event: Event) => {
      if (
        event.target instanceof Node &&
        popover.current?.contains(event.target)
      )
        return;
      setMenu(null);
    };
    document.addEventListener("pointerdown", close);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    const rect = popover.current?.getBoundingClientRect();
    if (rect && rect.bottom > window.innerHeight - 12)
      setMenu((value) =>
        value
          ? {
              ...value,
              top: Math.max(12, window.innerHeight - rect.height - 12),
            }
          : null,
      );
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [menu]);

  const selectBlock = (insert: boolean) => {
    if (!block.current) return;
    const rect = block.current.getBoundingClientRect();
    editor.update(
      () => {
        let node = $getNearestNodeFromDOMNode(block.current!);
        if (!node) return;
        node = node.getTopLevelElementOrThrow();
        if (insert) {
          const paragraph = $createParagraphNode();
          node.insertAfter(paragraph);
          paragraph.selectStart();
        } else if ($isElementNode(node)) node.selectStart();
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          const next = {
            ...position(rect),
            query: "",
            range: selection.clone(),
            slash: false,
          };
          menuState.current = next;
          setActive(0);
          setMenu(next);
        }
      },
      { discrete: true, tag: "history-push" },
    );
  };

  function blockAction(action: "up" | "down" | "duplicate") {
    const current = menuState.current;
    if (!current) return;
    editor.update(
      () => {
        const node = $getNodeByKey(
          current.range.anchor.key,
        )?.getTopLevelElementOrThrow();
        if (!node) return;
        if (action === "up") node.getPreviousSibling()?.insertBefore(node);
        if (action === "down") node.getNextSibling()?.insertAfter(node);
        if (action === "duplicate") {
          const serializeTree = (
            source: import("lexical").LexicalNode,
          ): import("lexical").SerializedLexicalNode => {
            const json = source.exportJSON();
            return {
              ...json,
              ...(source.getType() === "anchored-paragraph"
                ? { paragraphId: crypto.randomUUID() }
                : {}),
              ...($isElementNode(source)
                ? { children: source.getChildren().map(serializeTree) }
                : {}),
            };
          };
          node.insertAfter($parseSerializedNode(serializeTree(node)));
        }
        node.selectStart();
      },
      { discrete: true, tag: "history-push" },
    );
    setMenu(null);
    editor.focus();
  }

  return (
    <>
      {anchor && (
        <DraggableBlockPlugin_EXPERIMENTAL
          anchorElem={anchor}
          menuRef={handle}
          targetLineRef={line}
          isOnMenu={(element) => !!handle.current?.contains(element)}
          onElementChanged={(element) => {
            block.current = element;
          }}
          menuComponent={
            <div ref={handle} className={styles.handle}>
              <button
                type="button"
                aria-label="Add block"
                title="Add block"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectBlock(true)}
              >
                <Plus size={17} />
              </button>
              <button
                type="button"
                aria-label="Block actions"
                title="Drag to move · Click for block actions"
                onClick={() => selectBlock(false)}
              >
                <DotsSixVertical size={19} />
              </button>
            </div>
          }
          targetLineComponent={<div ref={line} className={styles.targetLine} />}
        />
      )}
      {menu &&
        createPortal(
          <div
            ref={popover}
            className={styles.slash}
            style={{ top: menu.top, left: menu.left }}
            role="dialog"
            aria-label={menu.slash ? "Slash commands" : "Block actions"}
          >
            <div className={styles.caption}>
              {menu.slash
                ? menu.query
                  ? `Blocks matching “${menu.query}”`
                  : "Add a block"
                : "Turn into"}
            </div>
            <BlockTypeOptions
              query={menu.query}
              activeIndex={active}
              onHover={setActive}
              onChoose={choose}
            />
            {!menu.slash && (
              <div className={styles.blockActions}>
                <button onClick={() => blockAction("up")}>Move up</button>
                <button onClick={() => blockAction("down")}>Move down</button>
                <button onClick={() => blockAction("duplicate")}>
                  Duplicate
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
