import { $isListItemNode, $isListNode } from '@lexical/list';
import { $isHeadingNode } from '@lexical/rich-text';
import { $insertNodeToNearestRoot } from '@lexical/utils';
import {
  $caretFromPoint,
  $createParagraphNode,
  $findMatchingParent,
  $getChildCaret,
  $getSelection,
  $getSiblingCaret,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  $isRootOrShadowRoot,
  $isTextNode,
  $isTextPointCaret,
  $splitAtPointCaretNext,
  type ElementNode,
  type LexicalNode,
  type PointCaret,
  type RangeSelection,
} from 'lexical';
import { $insertInList } from './block-lists.ts';
import { $isDefinedNode } from './block-node.ts';
import { $isTitleLane } from './block-tree.ts';
import { $countOn, $countOnAfter } from './list-continue.ts';
import {
  $createSplitLaneNode,
  $isSplitBlockNode,
  $isSplitLaneNode,
  $splitLanes,
  type SplitLaneNode,
} from './split-block.ts';

const $isListPart = (node: LexicalNode | null) =>
  $isListItemNode(node) || $isListNode(node);

/**
 * New blocks take the place of the empty line at the caret. Lexical can do this
 * while it inserts, but it then loses its place when that line was the only one
 * in a list, a column or a callout.
 */
function $removeEmptyLine(line: LexicalNode): void {
  let node: LexicalNode | null = line;
  // A chart without a title is not an empty line.
  while ($isElementNode(node) && node.isEmpty() && !$isDefinedNode(node)) {
    const parent: LexicalNode | null = node.getParent();
    node.remove(true);
    node = $isListPart(parent) ? parent : null;
  }
}

/**
 * Splits the text and lists around a caret, up to what holds blocks. Lexical
 * only stops at shadow roots, and would cut a set of columns in two.
 */
function $openPlace(selection: RangeSelection): PointCaret<'next'> {
  let caret: PointCaret<'next'> = $caretFromPoint(selection.anchor, 'next');
  if ($isTextPointCaret(caret)) {
    const { origin, offset } = caret;
    if (offset === 0) caret = $getSiblingCaret(origin, 'previous').getFlipped();
    else if (offset === origin.getTextContentSize())
      caret = $getSiblingCaret(origin, 'next');
  }
  for (;;) {
    const holder = caret.getParentAtCaret();
    if ($isRootOrShadowRoot(holder) || $isSplitLaneNode(holder)) return caret;
    const item = caret.getNodeAtCaret();
    const next = $splitAtPointCaretNext(caret, { $shouldSplit: () => false });
    if (!next) return caret;
    caret = next;
    // The entries that follow go on counting.
    const rest = caret.getNodeAtCaret();
    if ($isListItemNode(item) && $isListNode(rest) && item.getParent() === rest)
      $countOn(rest, item.getValue());
  }
}

function $insertAfter(caret: PointCaret<'next'>, nodes: LexicalNode[]): void {
  if ($isTextPointCaret(caret)) return;
  caret.splice(0, nodes);
}

/** A title is one line, so blocks go below it. A first line can fill it. */
function $insertBelowTitle(lane: SplitLaneNode, nodes: LexicalNode[]): void {
  const block = lane.getParent();
  if (!$isSplitBlockNode(block)) return;
  let body = $splitLanes(block)[1];
  // Deleting a selection can take the body with it.
  if (!body) {
    body = $createSplitLaneNode('second');
    block.append(body);
  }
  const title = lane.getFirstChild();
  const [first, ...others] = nodes;
  const fits =
    ($isHeadingNode(first) || $isParagraphNode(first)) && !first.isEmpty();
  let rest = nodes;
  if (fits && $isElementNode(title) && title.isEmpty()) {
    title.append(...first.getChildren());
    first.remove(true);
    rest = others;
  }
  if (rest.length === 0) {
    lane.selectEnd();
    return;
  }
  const line = body.getChildrenSize() === 1 ? body.getFirstChild() : null;
  $insertAfter($getChildCaret(body, 'next'), rest);
  if ($isParagraphNode(line)) $removeEmptyLine(line);
  rest.at(-1)?.selectEnd();
}

/** The column, or the part of a card, that directly holds this text. */
export const $laneOf = (node: LexicalNode): SplitLaneNode | null => {
  const holder = $findMatchingParent(
    node,
    (parent): parent is ElementNode =>
      $isSplitLaneNode(parent) || $isRootOrShadowRoot(parent)
  );
  return $isSplitLaneNode(holder) ? holder : null;
};

/** Puts whole blocks at a caret, in the column, quote or cell that has it. */
export function $insertBlocks(
  nodes: LexicalNode[],
  selection: RangeSelection
): void {
  const line = selection.anchor.getNode();
  const lane = $laneOf(line);
  if (lane && $isTitleLane(lane)) {
    $insertBelowTitle(lane, nodes);
    return;
  }
  $insertInList(line, nodes.at(-1), () =>
    $insertAfter($openPlace(selection), nodes)
  );
  if (!($isRootOrShadowRoot(line) || $isSplitLaneNode(line)))
    $removeEmptyLine(line);
  nodes.at(-1)?.selectEnd();
}

/** Reuse the empty slash paragraph as the writing line after a block. */
export function $insertAboveEmptyLine(node: LexicalNode): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const line = selection.anchor.getNode();
  if (!$isParagraphNode(line) || !line.isEmpty()) return false;
  line.insertBefore(node);
  line.select();
  return true;
}

/** At the start of a line a block goes above it. Lexical leaves a gap there. */
function $insertAboveLine(node: LexicalNode): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const text = selection.anchor.getNode();
  const line = text.getParent();
  if (selection.anchor.offset > 0 || !$isTextNode(text)) return false;
  if (!($isParagraphNode(line) || $isHeadingNode(line))) return false;
  if (!line.getFirstChild()?.is(text) || $laneOf(line)) return false;
  line.insertBefore(node);
  return true;
}

/** Puts one new block at the selection. */
export function $insertBlock(node: LexicalNode): void {
  if ($insertAboveLine(node)) return;
  const selection = $getSelection();
  if ($isRangeSelection(selection) && $laneOf(selection.focus.getNode())) {
    if (!selection.isCollapsed()) selection.removeText();
    $insertBlocks([node], selection);
    // There is always a line below to go on writing.
    if (!node.getNextSibling()) node.insertAfter($createParagraphNode());
    node.selectNext(0, 0);
  } else
    $countOnAfter(() => {
      if ($isRangeSelection(selection))
        $insertInList(selection.focus.getNode(), node, () =>
          $insertNodeToNearestRoot(node)
        );
      else $insertNodeToNearestRoot(node);
      return node;
    });
}
