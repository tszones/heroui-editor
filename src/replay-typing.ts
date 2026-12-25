import { $findMatchingParent } from '@lexical/utils';
import {
  $getNodeByKey,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  type NodeKey,
  type PointType,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { CONTINUED_EDIT_TAG } from './editor-history.ts';

/** Text without any of these has no shortcut in it. */
const marks = /[^\p{L}\p{N}\s.,!?，。！？、；：]|^\s*\p{N}+\.\s/u;
/** Shortcuts run on a space or a mark, so words can go in at once. */
const pieces = /[\p{L}\p{N}]+|./gsu;

/** The text of a paragraph that only holds plain typed text. */
function $typedText(key: NodeKey): string | null {
  const paragraph = $getNodeByKey(key);
  if (!$isParagraphNode(paragraph) || paragraph.getChildrenSize() !== 1)
    return null;
  const text = paragraph.getFirstChild();
  if (!$isTextNode(text) || !text.isSimpleText() || text.getFormat() !== 0)
    return null;
  const content = text.getTextContent();
  // Paragraph fences have already seen the actual Space or Enter. Never
  // synthesize a second confirmation by retyping a prefix before old text.
  if (/^(?:···|[ \t]*[`｀]{3,})[\w-]*[ 　]?$/.test(content)) return null;
  // A bare number or a single delimiter may be the first part of a shortcut.
  return marks.test(content) ||
    /^(?:[0-9０-９]+|[aiａｉ一])(?:[。、.]|$)/.test(content)
    ? content
    : null;
}

/** Puts the caret `distance` characters before the current one. */
function $stepBack(distance: number) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  let left = distance;
  let node = selection.anchor.getNode();
  let end = selection.anchor.offset;
  while (left > end) {
    const before = node.getPreviousSibling();
    if (!$isTextNode(before)) break;
    left -= end;
    node = before;
    end = before.getTextContentSize();
  }
  if ($isTextNode(node))
    node.select(Math.max(0, end - left), Math.max(0, end - left));
}

/**
 * Types the paragraphs again now that the Markdown shortcuts listen, so `# Hi`
 * is a heading however slow the connection was. The caret stays where it is.
 */
export function replayTyping(
  editor: LexicalEditor,
  paragraphs: ReadonlySet<NodeKey>
): () => void {
  if (paragraphs.size === 0) return () => {};
  if (editor.isComposing()) {
    // Lexical commits the composed word in an update of its own.
    const stop = editor.registerUpdateListener(() => {
      if (editor.isComposing()) return;
      stop();
      queueMicrotask(() => replayTyping(editor, paragraphs));
    });
    return stop;
  }
  const root = editor.getRootElement();
  const focused = root?.contains(root.ownerDocument.activeElement);
  const step = (run: () => void) =>
    editor.update(run, {
      discrete: true,
      tag: [
        HISTORY_MERGE_TAG,
        CONTINUED_EDIT_TAG,
        ...(focused ? [] : [SKIP_DOM_SELECTION_TAG]),
      ],
    });
  const readCaret = () => editor.read(() => $getSelection()?.clone() ?? null);
  let caret = readCaret();
  for (const key of paragraphs) {
    const typed = editor.read(() => {
      const text = $typedText(key);
      if (text === null) return null;
      const isHere = (point: PointType) =>
        $findMatchingParent(point.getNode(), $isParagraphNode)?.getKey() ===
        key;
      if (
        !$isRangeSelection(caret) ||
        !(isHere(caret.anchor) || isHere(caret.focus))
      )
        return { text, behind: null };
      // Selected words would lose their selection.
      if (!caret.isCollapsed()) return null;
      const { type, offset } = caret.anchor;
      return {
        text,
        behind: type === 'text' || offset === 0 ? text.length - offset : 0,
      };
    });
    if (!typed) continue;
    step(() => {
      const paragraph = $getNodeByKey(key);
      if ($isParagraphNode(paragraph)) paragraph.clear().select();
    });
    for (const [piece] of typed.text.matchAll(pieces))
      step(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText(piece);
      });
    const { behind } = typed;
    if (behind !== null) {
      if (behind > 0) step(() => $stepBack(behind));
      caret = readCaret();
    }
  }
  step(() => $setSelection(caret?.clone() ?? null));
  return () => {};
}
