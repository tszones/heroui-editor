import {
  $getSelection,
  $isRangeSelection,
  type ElementNode,
  type LexicalEditor,
  type RangeSelection,
} from 'lexical';

/** The caret rectangle; an empty line has none, so its block stands in. */
function caretRect(block: HTMLElement): DOMRect {
  const selection = block.ownerDocument.defaultView?.getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  const rect = range?.getClientRects()[0];
  return rect ?? block.getBoundingClientRect();
}

/** The caret is on the first or last line that shows, not only in the text. */
export function $isOnEdgeLine(
  editor: LexicalEditor,
  block: ElementNode,
  edge: 'first' | 'last'
): boolean {
  const element = editor.getElementByKey(block.getKey());
  if (!element || block.isEmpty()) return true;
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  const text = range.getBoundingClientRect();
  const caret = caretRect(element);
  const slack = caret.height / 2;
  return edge === 'first'
    ? caret.top < text.top + slack
    : caret.bottom > text.bottom - slack;
}

export function $collapsed(): RangeSelection | null {
  const selection = $getSelection();
  return $isRangeSelection(selection) && selection.isCollapsed()
    ? selection
    : null;
}

/** The caret stands at the very start or end of this block's text. */
export function $isAtEdge(
  selection: RangeSelection,
  block: ElementNode,
  edge: 'start' | 'end'
): boolean {
  if (block.isEmpty()) return true;
  const probe = selection.clone();
  if (edge === 'start') probe.anchor.set(block.getKey(), 0, 'element');
  else probe.focus.set(block.getKey(), block.getChildrenSize(), 'element');
  return probe.getTextContent() === '';
}
