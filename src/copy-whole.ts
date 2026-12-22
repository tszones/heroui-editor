import { $isListNode } from '@lexical/list';
import {
  $getRoot,
  $isParagraphNode,
  $isRangeSelection,
  $isRootNode,
  $isTextNode,
  type BaseSelection,
  type LexicalEditor,
  type LexicalNode,
  type PointType,
} from 'lexical';
import {
  type ClipboardFormats,
  readBlockClipboard,
} from './block-clipboard.ts';

function $reaches(point: PointType, edge: 'start' | 'end'): boolean {
  const start = point.getNode();
  let node: LexicalNode = start;
  const size = $isTextNode(start)
    ? start.getTextContentSize()
    : start.getChildrenSize();
  if (point.offset !== (edge === 'start' ? 0 : size)) return false;
  while (!$isRootNode(node)) {
    const beside =
      edge === 'start' ? node.getPreviousSibling() : node.getNextSibling();
    if (beside) return false;
    node = node.getParentOrThrow();
  }
  return true;
}

/**
 * The only block of the document when all of it is selected. Lexical copies
 * what is inside such a block and leaves the block out, so a table would paste
 * as loose rows. Lists keep themselves, and a paragraph is just its text.
 */
function $wholeBlock(selection: BaseSelection | null): LexicalNode | null {
  if (!$isRangeSelection(selection) || selection.isCollapsed()) return null;
  const root = $getRoot();
  const block = root.getFirstChild();
  if (!block || root.getChildrenSize() !== 1) return null;
  if ($isParagraphNode(block) || $isListNode(block)) return null;
  const [start, end] = selection.isBackward()
    ? [selection.focus, selection.anchor]
    : [selection.anchor, selection.focus];
  return $reaches(start, 'start') && $reaches(end, 'end') ? block : null;
}

/** The clipboard formats of that block, itself included. */
export function $copyWholeBlock(
  editor: LexicalEditor,
  selection: BaseSelection | null
): ClipboardFormats | null {
  const block = $wholeBlock(selection);
  return block && readBlockClipboard(editor, [block.getKey()]);
}
