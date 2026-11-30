import {
  $createRangeSelection,
  $getRoot,
  type LexicalEditor,
  type LexicalNode,
  type RangeSelection,
  type TextNode,
} from "lexical";

export type SelectionPoint = { path: number[]; offset: number };
export type SelectedRange = {
  sectionId: string;
  editor: LexicalEditor;
  range: RangeSelection;
  state: string;
  start: SelectionPoint;
  end: SelectionPoint;
};
export type ArticleSelection = {
  ranges: SelectedRange[];
  rect: DOMRect;
  text: string;
  native: Range;
  blockBottom: number;
};

function nodePath(node: LexicalNode): number[] {
  const path: number[] = [];
  let current = node;
  for (let parent = current.getParent(); parent; parent = current.getParent()) {
    path.unshift(parent.getChildren().findIndex((child) => child.is(current)));
    current = parent;
  }
  return path;
}

// Browser ranges also cover selections spanning separate section editors.
// Store exact node boundaries, never a string search (the same words may repeat).
export function captureArticleSelection(
  editors: Map<string, LexicalEditor>,
  native: Range,
): ArticleSelection | null {
  if (native.collapsed) return null;
  const ranges: SelectedRange[] = [];
  for (const [sectionId, editor] of editors) {
    const root = editor.getRootElement();
    if (!root?.isConnected || !native.intersectsNode(root)) continue;
    editor.getEditorState().read(() => {
      const selected: { node: TextNode; start: number; end: number }[] = [];
      for (const node of $getRoot().getAllTextNodes()) {
        const element = editor.getElementByKey(node.getKey());
        if (!element || !native.intersectsNode(element)) continue;
        const clipped = document.createRange();
        clipped.selectNodeContents(element);
        if (native.compareBoundaryPoints(Range.START_TO_START, clipped) > 0)
          clipped.setStart(native.startContainer, native.startOffset);
        if (native.compareBoundaryPoints(Range.END_TO_END, clipped) < 0)
          clipped.setEnd(native.endContainer, native.endOffset);
        if (clipped.collapsed || !clipped.toString().length) continue;
        const prefix = document.createRange();
        prefix.selectNodeContents(element);
        prefix.setEnd(clipped.startContainer, clipped.startOffset);
        const start = prefix.toString().length;
        selected.push({ node, start, end: start + clipped.toString().length });
      }
      const first = selected[0];
      const last = selected.at(-1);
      if (!first || !last) return;
      const range = $createRangeSelection();
      range.anchor.set(first.node.getKey(), first.start, "text");
      range.focus.set(last.node.getKey(), last.end, "text");
      range.format = first.node.getFormat();
      range.style = first.node.getStyle();
      ranges.push({
        sectionId,
        editor,
        range,
        state: JSON.stringify(editor.getEditorState().toJSON()),
        start: { path: nodePath(first.node), offset: first.start },
        end: { path: nodePath(last.node), offset: last.end },
      });
    });
  }
  // Map insertion order need not equal document order after a section remount.
  ranges.sort((a, b) =>
    a.editor
      .getRootElement()!
      .compareDocumentPosition(b.editor.getRootElement()!) &
    Node.DOCUMENT_POSITION_FOLLOWING
      ? -1
      : 1,
  );
  if (!ranges.length) return null;
  let blockBottom = native.getBoundingClientRect().bottom;
  const last = ranges.at(-1)!;
  last.editor.getEditorState().read(() => {
    const block = last.range.focus.getNode().getTopLevelElementOrThrow();
    blockBottom =
      last.editor.getElementByKey(block.getKey())?.getBoundingClientRect()
        .bottom ?? blockBottom;
  });
  return {
    ranges,
    rect: native.getBoundingClientRect(),
    text: native.toString(),
    native: native.cloneRange(),
    blockBottom,
  };
}

export function selectionUnchanged(selection: ArticleSelection) {
  return selection.ranges.every(
    ({ editor, state }) =>
      editor.getRootElement()?.isConnected &&
      JSON.stringify(editor.getEditorState().toJSON()) === state,
  );
}
