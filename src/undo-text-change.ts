import {
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  type EditorState,
  type ElementNode,
  type LexicalEditor,
  type NodeKey,
  type PointType,
} from 'lexical';
import { $textLine } from './text-line.ts';

/** Text that came in or went away at the caret, within one line. */
export interface TextChange {
  isInsert: boolean;
  line: NodeKey;
  /** The caret before and after. */
  from: number;
  to: number;
  text: string;
  /** The line up to the caret, before the change. */
  behind: string;
  /** Format and style of what was typed. */
  look: string;
  /** Selected text made way for it. */
  isReplacing: boolean;
}

/** Characters of the line before a point. */
function $offsetIn(line: ElementNode, point: PointType): number {
  let node = point.getNode();
  let offset = point.offset;
  if ($isElementNode(node))
    offset = node
      .getChildren()
      .slice(0, point.offset)
      .reduce((sum, child) => sum + child.getTextContentSize(), 0);
  while (!node.is(line)) {
    for (const sibling of node.getPreviousSiblings())
      offset += sibling.getTextContentSize();
    node = node.getParentOrThrow();
  }
  return offset;
}

function $readLine() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const node = selection.anchor.getNode();
  const line = $textLine(node);
  const first = line?.getFirstChild();
  // Beside a picture the caret is in what holds the lines.
  if (!line || ($isElementNode(first) && !first.isInline())) return null;
  if (!line.is($textLine(selection.focus.getNode()))) return null;
  const anchor = $offsetIn(line, selection.anchor);
  const focus = selection.isCollapsed()
    ? anchor
    : $offsetIn(line, selection.focus);
  return {
    key: line.getKey(),
    text: line.getTextContent(),
    start: Math.min(anchor, focus),
    end: Math.max(anchor, focus),
    look: $isTextNode(node) ? `${node.getFormat()} ${node.getStyle()}` : '',
  };
}

/** Null for everything that is not typing or deleting at the caret. */
export function readTextChange(
  editor: LexicalEditor,
  last: EditorState,
  next: EditorState
): TextChange | null {
  const before = last.read($readLine, { editor });
  const after = next.read($readLine, { editor });
  if (!before || before.key !== after?.key || after.start !== after.end)
    return null;
  const { start, end } = before;
  const caret = after.start;
  const from = Math.min(start, caret);
  const isInsert = caret > start;
  const removed = isInsert
    ? end
    : before.text.length - after.text.length + from;
  if (
    before.text.slice(0, from) !== after.text.slice(0, from) ||
    before.text.slice(removed) !== after.text.slice(caret)
  )
    return null;
  const text = isInsert
    ? after.text.slice(from, caret)
    : before.text.slice(from, removed);
  // Backspace leaves the caret before what went, Delete does not move it.
  if (!isInsert && (start !== end || (start !== removed && start !== from)))
    return null;
  if (!text || text.includes('\n')) return null;
  return {
    isInsert,
    line: after.key,
    from: start,
    to: caret,
    text,
    behind: before.text.slice(0, start),
    look: after.look,
    isReplacing: start !== end,
  };
}
