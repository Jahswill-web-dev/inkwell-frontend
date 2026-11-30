"use client";

import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { CheckListPlugin } from "@lexical/react/LexicalCheckListPlugin";
import { BlockEditorPlugin } from "./block-editor-plugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { LinkNode } from "@lexical/link";
import { ListItemNode, ListNode } from "@lexical/list";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import {
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  DecoratorNode,
  ParagraphNode,
  SELECTION_CHANGE_COMMAND,
  type EditorState,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedParagraphNode,
  type Spread,
} from "lexical";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { normalizeEditorState, type DraftSection } from "./draft-editor-data";
import styles from "./draft-editor.module.css";

type SerializedImageNode = Spread<
  { altText: string; src: string },
  SerializedLexicalNode
>;

class ImageNode extends DecoratorNode<ReactNode> {
  __src: string;
  __altText: string;

  static getType() {
    return "image";
  }

  static clone(node: ImageNode) {
    return new ImageNode(node.__src, node.__altText, node.__key);
  }

  static importJSON(serializedNode: SerializedImageNode) {
    return new ImageNode(serializedNode.src, serializedNode.altText);
  }

  constructor(src: string, altText: string, key?: NodeKey) {
    super(key);
    this.__src = src;
    this.__altText = altText;
  }

  exportJSON(): SerializedImageNode {
    return {
      altText: this.__altText,
      src: this.__src,
      type: "image",
      version: 1,
    };
  }

  createDOM() {
    return document.createElement("span");
  }

  updateDOM() {
    return false;
  }

  decorate() {
    return (
      <figure className={styles.editorImage}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={this.__src} alt={this.__altText} />
      </figure>
    );
  }
}

type SerializedAnchoredParagraphNode = Spread<
  { paragraphId: string },
  SerializedParagraphNode
>;

class AnchoredParagraphNode extends ParagraphNode {
  __paragraphId: string;

  static getType() {
    return "anchored-paragraph";
  }

  static clone(node: AnchoredParagraphNode) {
    return new AnchoredParagraphNode(node.__paragraphId, node.__key);
  }

  static importJSON(serialized: SerializedAnchoredParagraphNode) {
    return new AnchoredParagraphNode(serialized.paragraphId).updateFromJSON(
      serialized,
    );
  }

  constructor(paragraphId = crypto.randomUUID(), key?: NodeKey) {
    super(key);
    this.__paragraphId = paragraphId;
  }

  exportJSON(): SerializedAnchoredParagraphNode {
    return {
      ...super.exportJSON(),
      type: "anchored-paragraph",
      paragraphId: this.__paragraphId,
      version: 1,
    };
  }

  createDOM(config: Parameters<ParagraphNode["createDOM"]>[0]) {
    const element = super.createDOM(config);
    element.dataset.paragraphId = this.__paragraphId;
    return element;
  }
}

export const DRAFT_EDITOR_NODES = [
  HeadingNode,
  QuoteNode,
  ListNode,
  ListItemNode,
  LinkNode,
  ImageNode,
  AnchoredParagraphNode,
];

export function insertEditorImage(
  editor: LexicalEditor,
  src: string,
  altText: string,
) {
  editor.update(() => $insertNodes([new ImageNode(src, altText)]));
}

function EditorBridge({
  onEditor,
  onSelection,
}: {
  onEditor: (editor: LexicalEditor) => void;
  onSelection: (text: string) => void;
}) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    onEditor(editor);
    const reportSelection = () => {
      const selection = $getSelection();
      onSelection(
        $isRangeSelection(selection) ? selection.getTextContent() : "",
      );
      return false;
    };
    return editor.registerCommand(
      SELECTION_CHANGE_COMMAND,
      reportSelection,
      COMMAND_PRIORITY_LOW,
    );
  }, [editor, onEditor, onSelection]);

  return null;
}

export function DraftRichSection({
  section,
  index,
  isActive = false,
  readOnly = false,
  onChange,
  onTitleChange,
  onEditor,
  onSelection,
  showSectionNumber = true,
  appearance = "default",
  temporaryContent,
}: {
  section: DraftSection;
  index: number;
  isActive?: boolean;
  readOnly?: boolean;
  onChange?: (sectionId: string, editorState: string) => void;
  onTitleChange?: (sectionId: string, title: string) => void;
  onEditor?: (sectionId: string, editor: LexicalEditor) => void;
  onSelection?: (sectionId: string, text: string) => void;
  showSectionNumber?: boolean;
  appearance?: "default" | "editorial";
  temporaryContent?: ReactNode;
}) {
  const editorialHeadingRef = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const heading = editorialHeadingRef.current;
    if (!heading) return;
    const resize = () => {
      heading.style.height = "auto";
      heading.style.height = `${heading.scrollHeight + 2}px`;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [appearance, section.title]);
  const initialConfig = {
    namespace: `inkwell-draft-${section.id}-${readOnly ? "preview" : "editor"}`,
    editable: !readOnly,
    editorState: normalizeEditorState(section.editorState),
    nodes: DRAFT_EDITOR_NODES,
    theme: {
      paragraph: styles.editorParagraph,
      quote: styles.editorQuote,
      heading: {
        h1: styles.editorLargeHeading,
        h2: styles.editorHeading,
        h3: styles.editorSubheading,
      },
      list: {
        ul: styles.editorList,
        ol: styles.editorList,
        listitem: styles.editorListItem,
        checklist: styles.editorChecklist,
        listitemChecked: styles.editorChecked,
        listitemUnchecked: styles.editorUnchecked,
        nested: { listitem: styles.editorNestedListItem },
      },
      link: styles.editorLink,
      text: {
        code: styles.inlineCode,
        bold: styles.bold,
        italic: styles.italic,
        underline: styles.underline,
        strikethrough: styles.strikethrough,
        underlineStrikethrough: styles.underlineStrikethrough,
      },
    },
    onError(error: Error) {
      throw error;
    },
  };

  return (
    <section
      className={`${styles.articleSection} ${appearance === "editorial" ? styles.editorialSection : ""}`}
      data-section-id={section.id}
      id={`draft-section-${section.id}`}
    >
      {index > 0 ? (
        readOnly || !onTitleChange ? (
          <h2 aria-current={isActive ? "location" : undefined}>
            {showSectionNumber ? `${index}. ` : ""}
            {section.title}
          </h2>
        ) : appearance === "editorial" ? (
          <textarea
            ref={editorialHeadingRef}
            rows={1}
            aria-current={isActive ? "location" : undefined}
            aria-label={`Section heading: ${section.title}`}
            className={styles.sectionTitleInput}
            maxLength={300}
            onChange={(event) =>
              onTitleChange(
                section.id,
                event.target.value.replace(/\r?\n/g, " "),
              )
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
            value={section.title}
          />
        ) : (
          <input
            aria-current={isActive ? "location" : undefined}
            aria-label={`Section heading: ${section.title}`}
            className={styles.sectionTitleInput}
            maxLength={300}
            onChange={(event) => onTitleChange(section.id, event.target.value)}
            value={section.title}
          />
        )
      ) : null}
      <div hidden={Boolean(temporaryContent)}>
        <LexicalComposer initialConfig={initialConfig}>
          <div className={styles.editorShell}>
            <RichTextPlugin
              contentEditable={
                <ContentEditable
                  aria-label={`${section.title} draft content`}
                  className={styles.editorContent}
                />
              }
              placeholder={
                <span className={styles.editorPlaceholder}>
                  Type / for blocks, or start writing…
                </span>
              }
              ErrorBoundary={({ children }) => children}
            />
            {!readOnly ? (
              <>
                <HistoryPlugin />
                <ListPlugin />
                <CheckListPlugin disableTakeFocusOnClick />
                <BlockEditorPlugin />
                <LinkPlugin />
                <OnChangePlugin
                  ignoreSelectionChange
                  onChange={(editorState: EditorState) =>
                    onChange?.(section.id, JSON.stringify(editorState.toJSON()))
                  }
                />
                <EditorBridge
                  onEditor={(editor) => onEditor?.(section.id, editor)}
                  onSelection={(text) => onSelection?.(section.id, text)}
                />
              </>
            ) : null}
          </div>
        </LexicalComposer>
      </div>
      {temporaryContent}
    </section>
  );
}

export type { LexicalEditor, LexicalNode };
