import {
  $createRangeSelection,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  type PointType,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

/** Which block, and how many characters into it. */
type Point = { block: number; offset: number };
export type EditorPlace = {
  anchor: Point | null;
  focus: Point | null;
  scrollTop: number;
};

const scrollerOf = (editor: LexicalEditor) =>
  editor.getRootElement()?.closest('[data-editor-scroll]') ?? null;

function $pointOf(point: PointType): Point | null {
  const node = point.getNode();
  const block = node.getTopLevelElement();
  if (!block) return null;
  let offset = point.type === 'text' ? point.offset : 0;
  if ($isElementNode(block))
    for (const text of block.getAllTextNodes()) {
      if (text.is(node) || !text.isBefore(node)) break;
      offset += text.getTextContentSize();
    }
  return { block: block.getIndexWithinParent(), offset };
}

/** Read before an editor goes away, for the one that takes its place. */
export function readPlace(
  editor: LexicalEditor,
  state = editor.getEditorState()
): EditorPlace {
  const scrollTop = scrollerOf(editor)?.scrollTop ?? 0;
  return state.read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection))
      return { anchor: null, focus: null, scrollTop };
    return {
      anchor: $pointOf(selection.anchor),
      focus: $pointOf(selection.focus),
      scrollTop,
    };
  });
}

function $setPoint(point: PointType, { block, offset }: Point) {
  const root = $getRoot();
  const element = root.getChildAtIndex(
    Math.min(block, root.getChildrenSize() - 1)
  );
  if (!$isElementNode(element)) return;
  let rest = offset;
  const texts = element.getAllTextNodes();
  for (const text of texts) {
    const size = text.getTextContentSize();
    if (rest <= size && $isTextNode(text)) {
      point.set(text.getKey(), rest, 'text');
      return;
    }
    rest -= size;
  }
  const last = texts.at(-1);
  if (last) point.set(last.getKey(), last.getTextContentSize(), 'text');
  else point.set(element.getKey(), 0, 'element');
}

function selectPlace(editor: LexicalEditor, place: EditorPlace, tag: string) {
  const { anchor, focus } = place;
  if (!anchor || !focus) return;
  editor.update(
    () => {
      if ($getRoot().isEmpty()) return;
      const selection = $createRangeSelection();
      $setPoint(selection.anchor, anchor);
      $setPoint(selection.focus, focus);
      $setSelection(selection);
    },
    { discrete: true, tag: [HISTORY_MERGE_TAG, tag] }
  );
}

/** The caret goes back where it was, and the keyboard stays where it is. */
export function restorePlace(editor: LexicalEditor, place: EditorPlace): void {
  // The document arrives right after the editor.
  queueMicrotask(() => {
    selectPlace(editor, place, SKIP_DOM_SELECTION_TAG);
    const root = editor.getRootElement();
    const scroller = scrollerOf(editor);
    if (scroller) scroller.scrollTop = place.scrollTop;
    // The browser puts the caret of a new text at its start, unless somebody
    // points at another place.
    const controller = new AbortController();
    const { signal } = controller;
    const stop = () => controller.abort();
    root?.addEventListener('pointerdown', stop, { signal });
    root?.addEventListener(
      'focus',
      () => {
        stop();
        selectPlace(editor, place, SKIP_SCROLL_INTO_VIEW_TAG);
      },
      { signal }
    );
  });
}
