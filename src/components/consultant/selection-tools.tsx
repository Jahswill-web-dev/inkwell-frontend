"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  DotsThree,
  LinkSimple,
  Sparkle,
  TextB,
  TextItalic,
  X,
  ArrowUp,
  CaretDown,
  TextUnderline,
  TextStrikethrough,
  Code,
  Eraser,
} from "@phosphor-icons/react";
import {
  $getSelection,
  $isRangeSelection,
  $setSelection,
  createEditor,
  type EditorState,
  type LexicalEditor,
  type TextFormatType,
} from "lexical";
import { $patchStyleText } from "@lexical/selection";
import { $isLinkNode, TOGGLE_LINK_COMMAND } from "@lexical/link";
import {
  $changeBlockType,
  $currentBlockType,
  BLOCK_TYPES,
  BlockTypeOptions,
  type BlockType,
} from "@/components/articles/draft-editor/block-types";
import {
  consultantRequest as api,
  type Article,
  type Section,
} from "@/lib/consultant/client";
import {
  captureArticleSelection,
  selectionUnchanged,
  type ArticleSelection,
} from "@/lib/consultant/editor-selection";
import styles from "./selection-tools.module.css";
import { DRAFT_EDITOR_NODES } from "@/components/articles/draft-editor/draft-rich-section";

type Panel = "toolbar" | "more" | "link" | "ai";
type Response = { mode: "edit" | "ask"; text: string; target_version: string };

export function SelectionTools({
  articleId,
  editors,
  enabled,
  prepare,
  onApply,
}: {
  articleId: string;
  editors: Map<string, LexicalEditor>;
  enabled: boolean;
  prepare: () => Promise<Article>;
  onApply: (
    sections: Section[],
    version: string,
    commit: () => void,
  ) => Promise<void>;
}) {
  const [selection, setSelection] = useState<ArticleSelection | null>(null);
  const [panel, setPanel] = useState<Panel>("toolbar");
  const [mode, setMode] = useState<"edit" | "ask">("edit");
  const [instruction, setInstruction] = useState("");
  const [response, setResponse] = useState<Response | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [measured, setMeasured] = useState<{
    panel: Panel;
    height: number;
    width: number;
  } | null>(null);
  const hasSelection = !!selection;
  let blockType: BlockType = "paragraph";
  const formats = new Set<TextFormatType>();
  if (selection && selectionUnchanged(selection)) {
    selection.ranges[0].editor.getEditorState().read(() => {
      blockType = $currentBlockType(selection.ranges[0].range);
      (
        [
          "bold",
          "italic",
          "underline",
          "strikethrough",
          "code",
        ] as TextFormatType[]
      ).forEach((value) => {
        if (selection.ranges.every((target) => target.range.hasFormat(value)))
          formats.add(value);
      });
    });
  }

  const surface = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const sequence = useRef(0);
  const currentPanel = useRef(panel);
  useLayoutEffect(() => {
    currentPanel.current = panel;
  }, [panel]);

  const close = () => {
    sequence.current++;
    setSelection(null);
    setPanel("toolbar");
    setResponse(null);
    setError("");
    setBusy(false);
  };

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;
    const capture = () => {
      if (currentPanel.current !== "toolbar") return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (currentPanel.current !== "toolbar") return;
        const native = window.getSelection();
        if (!native?.rangeCount || native.isCollapsed) {
          setSelection(null);
          return;
        }
        const range = native.getRangeAt(0);
        // Selections outside the article must never expose editing actions.
        const roots = [...editors.values()].map((editor) =>
          editor.getRootElement(),
        );
        if (
          !roots.some((root) => root?.contains(range.startContainer)) ||
          !roots.some((root) => root?.contains(range.endContainer))
        ) {
          setSelection(null);
          return;
        }
        setSelection(captureArticleSelection(editors, range));
      }, 0);
    };
    const outside = (event: PointerEvent) => {
      if (surface.current?.contains(event.target as Node)) return;
      sequence.current++;
      setPanel("toolbar");
      setResponse(null);
      setError("");
      setBusy(false);
      setSelection(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      else if (
        event.key === "Tab" &&
        !event.defaultPrevented &&
        !window.getSelection()?.isCollapsed &&
        currentPanel.current === "toolbar" &&
        surface.current &&
        !surface.current.contains(document.activeElement)
      ) {
        event.preventDefault();
        surface.current.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    const reposition = () => {
      setSelection((value) => {
        if (!value) return null;
        const rect = value.native.getBoundingClientRect();
        return {
          ...value,
          rect,
          blockBottom: value.blockBottom + rect.bottom - value.rect.bottom,
        };
      });
    };
    document.addEventListener("selectionchange", capture);
    document.addEventListener("pointerup", capture);
    document.addEventListener("keyup", capture);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      // Invalidate any request still pending when this subscription is removed.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      sequence.current++;
      clearTimeout(timer);
      document.removeEventListener("selectionchange", capture);
      document.removeEventListener("pointerup", capture);
      document.removeEventListener("keyup", capture);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [editors, enabled]);

  useEffect(() => {
    if (panel === "ai" && !response) input.current?.focus();
  }, [panel, response]);

  useEffect(() => {
    const element = surface.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      setMeasured({
        panel,
        height: element.getBoundingClientRect().height,
        width: element.getBoundingClientRect().width,
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [panel, enabled, hasSelection]);

  useEffect(() => {
    if (
      !enabled ||
      !selection ||
      panel === "toolbar" ||
      typeof Highlight === "undefined" ||
      !CSS.highlights
    )
      return;
    // Install this browser-supported rule at runtime: Turbopack's CSS parser
    // does not yet recognize the Custom Highlight pseudo-element.
    const highlightStyle = document.createElement("style");
    highlightStyle.textContent =
      "::highlight(inkwell-selection) { background-color: #dce8fc; color: inherit; }";
    document.head.append(highlightStyle);
    CSS.highlights.set("inkwell-selection", new Highlight(selection.native));
    return () => {
      CSS.highlights.delete("inkwell-selection");
      highlightStyle.remove();
    };
  }, [enabled, selection, panel]);

  if (!enabled || !selection || typeof document === "undefined") return null;

  function mutate(action: (editor: LexicalEditor) => void) {
    if (!selection || !selectionUnchanged(selection)) {
      setError("This passage changed. Select it again.");
      return;
    }
    for (const target of selection.ranges) {
      target.editor.update(
        () => {
          $setSelection(target.range.clone());
          action(target.editor);
        },
        { discrete: true, tag: "history-push" },
      );
    }
    close();
  }
  const format = (value: TextFormatType) =>
    mutate(() => {
      const range = $getSelection();
      if ($isRangeSelection(range)) range.formatText(value);
    });

  async function submit() {
    if (!selection || instruction.trim().length < 3 || busy) return;
    const request = ++sequence.current;
    setBusy(true);
    setError("");
    setResponse(null);
    try {
      if (!selectionUnchanged(selection))
        throw new Error("This passage changed. Select it again.");
      const article = await prepare();
      if (request !== sequence.current) return;
      const result = await api<Response>(
        `articles/${articleId}/selection-requests`,
        "POST",
        {
          instruction: instruction.trim(),
          mode,
          targets: selection.ranges.map(({ sectionId, start, end }) => ({
            section_id: sectionId,
            start,
            end,
          })),
        },
        { "If-Unmodified-Since": article.draft_updated_at ?? "" },
      );
      if (request !== sequence.current) return;
      if (!selectionUnchanged(selection))
        throw new Error("This passage changed. Select it again.");
      setResponse(result);
    } catch (reason) {
      if (request === sequence.current) setError((reason as Error).message);
    } finally {
      if (request === sequence.current) setBusy(false);
    }
  }

  async function accept() {
    if (!selection || !response || response.mode !== "edit" || busy) return;
    if (!selectionUnchanged(selection)) {
      setError("This passage changed. Select it again before replacing it.");
      return;
    }
    setBusy(true);
    setError("");
    // Compute changes in detached editors. The live document changes only after
    // persistence succeeds, so a failed approval remains safely retryable.
    const next: Section[] = [];
    const proposed: { editor: LexicalEditor; state: EditorState }[] = [];
    try {
      const article = await prepare();
      if (!selectionUnchanged(selection))
        throw new Error("This passage changed. Select it again.");
      if (
        Date.parse(article.draft_updated_at ?? "") !==
        Date.parse(response.target_version)
      )
        throw new Error(
          "Your draft changed. Generate a new suggestion before replacing it.",
        );
      for (let i = 0; i < selection.ranges.length; i++) {
        const target = selection.ranges[i];
        target.editor.setEditable(false);
        const detached = createEditor({
          namespace: "inkwell-selection-preview",
          nodes: DRAFT_EDITOR_NODES,
          editorState: target.editor.getEditorState(),
          onError: (reason) => {
            throw reason;
          },
        });
        detached.update(
          () => {
            $setSelection(target.range.clone());
            const range = $getSelection();
            if ($isRangeSelection(range)) {
              if (i === 0) range.insertRawText(response.text);
              else range.removeText();
            }
          },
          { discrete: true, tag: "history-push" },
        );
        const section = article.sections.find(
          (item) => item.id === target.sectionId,
        )!;
        next.push({
          ...section,
          editor_state: JSON.stringify(detached.getEditorState().toJSON()),
        });
        proposed.push({
          editor: target.editor,
          state: detached.getEditorState(),
        });
      }
      await onApply(
        article.sections.map(
          (section) => next.find((item) => item.id === section.id) ?? section,
        ),
        response.target_version,
        () =>
          proposed.forEach(({ editor, state }) =>
            editor.setEditorState(state, { tag: "history-push" }),
          ),
      );
      close();
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    } finally {
      selection.ranges.forEach(({ editor }) => editor.setEditable(true));
    }
  }

  const width =
    measured?.panel === panel
      ? measured.width
      : panel === "toolbar"
        ? 500
        : panel === "more"
          ? 300
          : 410;
  const left = Math.max(
    12,
    Math.min(selection.rect.right - width, window.innerWidth - width - 12),
  );
  const panelHeight =
    measured?.panel === panel ? measured.height : panel === "more" ? 650 : 250;
  const below = selection.rect.bottom + 12;
  const above = selection.rect.top - panelHeight - 12;
  const top =
    panel === "toolbar"
      ? Math.max(12, selection.rect.top - 50)
      : below + panelHeight < window.innerHeight - 12
        ? below
        : Math.max(12, Math.min(above, window.innerHeight - panelHeight - 12));

  function link() {
    setUrl("");
    const target = selection!.ranges[0];
    target.editor.getEditorState().read(() => {
      const node = target.range.anchor.getNode();
      const parent = node.getParent();
      if ($isLinkNode(parent)) setUrl(parent.getURL());
    });
    setPanel("link");
    setError("");
  }

  return createPortal(
    <div
      ref={surface}
      className={`${styles.surface} ${panel === "toolbar" ? styles.toolbar : styles.popover} ${panel === "more" ? styles.menu : ""}`}
      style={{ top, left }}
      role={panel === "toolbar" ? "toolbar" : "dialog"}
      aria-label={
        panel === "toolbar"
          ? "Selected text tools"
          : panel === "ai"
            ? "Ask AI about selected text"
            : panel === "link"
              ? "Edit link"
              : "More formatting"
      }
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("button"))
          event.preventDefault();
      }}
    >
      {panel === "toolbar" ? (
        <>
          <button
            aria-label="Turn into"
            aria-expanded={panel !== "toolbar"}
            onClick={() => setPanel("more")}
          >
            {BLOCK_TYPES.find((item) => item.id === blockType)?.label ?? "Text"}
            <CaretDown size={13} />
          </button>
          <span className={styles.separator} />
          <button
            className={styles.ai}
            onClick={() => {
              setPanel("ai");
              setResponse(null);
              setError("");
            }}
          >
            <Sparkle size={16} />
            Ask AI
          </button>
          <button
            aria-pressed={formats.has("bold")}
            aria-label="Bold"
            onClick={() => format("bold")}
          >
            <TextB size={18} />
          </button>
          <button
            aria-pressed={formats.has("italic")}
            aria-label="Italic"
            onClick={() => format("italic")}
          >
            <TextItalic size={18} />
          </button>
          <button
            aria-label="Underline"
            aria-pressed={formats.has("underline")}
            onClick={() => format("underline")}
          >
            <TextUnderline size={18} />
          </button>
          <button
            aria-label="Strikethrough"
            aria-pressed={formats.has("strikethrough")}
            onClick={() => format("strikethrough")}
          >
            <TextStrikethrough size={18} />
          </button>
          <button
            aria-label="Inline code"
            aria-pressed={formats.has("code")}
            onClick={() => format("code")}
          >
            <Code size={18} />
          </button>
          <button aria-label="Add or edit link" onClick={link}>
            <LinkSimple size={18} />
          </button>
          <button aria-label="More formatting" onClick={() => setPanel("more")}>
            <DotsThree size={20} />
          </button>
        </>
      ) : (
        <>
          <div className={styles.header}>
            <strong>
              {panel === "ai" ? (
                <>
                  <Sparkle size={16} />
                  {response
                    ? response.mode === "ask"
                      ? "Answer"
                      : "Suggested edit"
                    : "Ask AI"}
                </>
              ) : panel === "link" ? (
                "Edit link"
              ) : (
                "Turn into"
              )}
            </strong>
            <button aria-label="Close selection tools" onClick={close}>
              <X size={18} />
            </button>
          </div>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          {panel === "more" && (
            <>
              <BlockTypeOptions
                value={blockType}
                onChoose={(type) => mutate(() => $changeBlockType(type))}
              />
              <div className={styles.colorControls}>
                <div className={styles.colorControl}>
                  <button
                    aria-label="Apply text color"
                    onClick={() =>
                      mutate(() => {
                        const range = $getSelection();
                        if ($isRangeSelection(range))
                          $patchStyleText(range, { color: "#0b1947" });
                      })
                    }
                  >
                    Text color
                  </button>
                  <input
                    aria-label="Text color"
                    type="color"
                    defaultValue="#0b1947"
                    onChange={(event) =>
                      mutate(() => {
                        const range = $getSelection();
                        if ($isRangeSelection(range))
                          $patchStyleText(range, { color: event.target.value });
                      })
                    }
                  />
                </div>
                <div className={styles.colorControl}>
                  <button
                    aria-label="Highlight selection"
                    onClick={() =>
                      mutate(() => {
                        const range = $getSelection();
                        if ($isRangeSelection(range))
                          $patchStyleText(range, {
                            "background-color": "#fff1a8",
                          });
                      })
                    }
                  >
                    Highlight
                  </button>
                  <input
                    aria-label="Highlight color"
                    type="color"
                    defaultValue="#fff1a8"
                    onChange={(event) =>
                      mutate(() => {
                        const range = $getSelection();
                        if ($isRangeSelection(range))
                          $patchStyleText(range, {
                            "background-color": event.target.value,
                          });
                      })
                    }
                  />
                </div>
              </div>
              <button
                className={styles.clear}
                onClick={() =>
                  mutate(() => {
                    const range = $getSelection();
                    if ($isRangeSelection(range))
                      range.extract().forEach((node) => {
                        if (node.getType() === "text") {
                          const text = node as import("lexical").TextNode;
                          text.setFormat(0);
                          text.setStyle("");
                        }
                      });
                  })
                }
              >
                <Eraser size={18} />
                Clear formatting
              </button>
            </>
          )}
          {panel === "link" && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                try {
                  const parsed = new URL(url);
                  if (!["http:", "https:", "mailto:"].includes(parsed.protocol))
                    throw new Error();
                  mutate((editor) => {
                    editor.dispatchCommand(TOGGLE_LINK_COMMAND, parsed.href);
                  });
                } catch {
                  setError("Enter a valid https://, http:// or mailto: link.");
                }
              }}
            >
              <label>
                URL
                <input
                  type="url"
                  autoFocus
                  required
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://example.com"
                />
              </label>
              <div className={styles.footer}>
                <button type="submit" className={styles.primary}>
                  Apply link
                </button>
                <button
                  type="button"
                  onClick={() =>
                    mutate((editor) => {
                      editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
                    })
                  }
                >
                  Remove link
                </button>
              </div>
            </form>
          )}
          {panel === "ai" &&
            (response ? (
              <>
                <p className={styles.result}>{response.text}</p>
                {response.mode === "ask" && (
                  <p className={styles.hint}>
                    Answer only. Your article is unchanged.
                  </p>
                )}
                <div className={styles.footer}>
                  {response.mode === "edit" && (
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => void accept()}
                    >
                      {busy ? "Saving…" : "Replace selection"}
                    </button>
                  )}
                  <button disabled={busy} onClick={() => void submit()}>
                    Try again
                  </button>
                  <button disabled={busy} onClick={close}>
                    {response.mode === "ask" ? "Done" : "Discard"}
                  </button>
                </div>
              </>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                <div className={styles.tabs}>
                  <button
                    type="button"
                    aria-pressed={mode === "edit"}
                    disabled={busy}
                    onClick={() => setMode("edit")}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === "ask"}
                    disabled={busy}
                    onClick={() => setMode("ask")}
                  >
                    Ask
                  </button>
                </div>
                <textarea
                  ref={input}
                  aria-label="Request about selected text"
                  value={instruction}
                  minLength={3}
                  maxLength={1200}
                  required
                  disabled={busy}
                  onChange={(event) => setInstruction(event.target.value)}
                  placeholder={
                    mode === "edit"
                      ? "Describe the change…"
                      : "Ask about this passage…"
                  }
                />
                <div className={styles.footer}>
                  {mode === "edit" && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setInstruction(
                            "Make this shorter while preserving its meaning.",
                          );
                          input.current?.focus();
                        }}
                      >
                        Shorten
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setInstruction(
                            "Make this more conversational while preserving my point of view.",
                          );
                          input.current?.focus();
                        }}
                      >
                        Change tone
                      </button>
                    </>
                  )}
                  <button
                    className={styles.primary}
                    type="submit"
                    disabled={busy || instruction.trim().length < 3}
                    aria-label={
                      busy ? "Preparing response" : "Send selection request"
                    }
                  >
                    {busy ? "Thinking…" : <ArrowUp size={18} />}
                  </button>
                </div>
              </form>
            ))}
        </>
      )}
    </div>,
    document.body,
  );
}
