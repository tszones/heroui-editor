import {
  $createListItemNode,
  $isListItemNode,
  $isListNode,
  type ListItemNode,
  type ListNode,
} from '@lexical/list';
import { $isQuoteNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $deepCopy,
  $isElementNode,
  $isParagraphNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import { $isColumns, $removeColumn } from './block-columns.ts';
import {
  $changeItemType,
  $cutListAfter,
  $emptyListLike,
  $insertAllAfter,
  $removeEmptyList,
  listOf,
} from './block-lists.ts';
import { definitionOf } from './block-node.ts';
import { $openQuote, $settleQuote } from './block-quote.ts';
import {
  $isBlockContainer,
  $listBlocks,
  $nestingItems,
  type BlockNode,
} from './block-tree.ts';
import { $isCalloutNode } from './callout-node.ts';
import { $isSplitBlockNode, $isSplitLaneNode } from './split-block.ts';

/** A block on its way to another place, with what comes along. */
export interface BlockPiece {
  node: BlockNode;
  /** What is nested under a list item. */
  nested: ListItemNode[];
  /** The list an item came from. */
  list: ListNode | null;
}

export function $pieceOf(node: BlockNode): BlockPiece {
  if (!$isListItemNode(node)) return { node, nested: [], list: null };
  return { node, nested: $nestingItems(node), list: listOf(node) };
}

export function $copyPiece({ node, nested, list }: BlockPiece): BlockPiece {
  return { node: $deepCopy(node), nested: nested.map($deepCopy), list };
}

export interface BlockPlace {
  /** A block, or a whole list. */
  target: LexicalNode;
  /** `inside` is the first place in a container or under a list item. */
  side: 'before' | 'after' | 'inside';
  /** Paragraphs put between list items become items. */
  join?: boolean;
  /** Images join the row of images of the target. */
  beside?: boolean;
}

/** An empty node that holds the place while the blocks move there. */
function $openGap({ target, side }: BlockPlace): ElementNode {
  if (side === 'inside') return $openGapInside(target);
  const gap = $isListItemNode(target)
    ? $createListItemNode()
    : $createParagraphNode();
  if (side === 'before') target.insertBefore(gap, false);
  else ($nestingItems(target).at(-1) ?? target).insertAfter(gap, false);
  return gap;
}

function $openGapInside(target: LexicalNode): ElementNode {
  if ($isListItemNode(target)) {
    const gap = $createListItemNode();
    const inner = $nestingItems(target)[0]?.getFirstChild();
    if ($isListNode(inner)) inner.splice(0, 0, [gap]);
    else {
      const list = $emptyListLike(listOf(target)).append(gap);
      target.insertAfter($createListItemNode().append(list), false);
    }
    return gap;
  }
  const gap = $createParagraphNode();
  if ($isQuoteNode(target)) {
    $openQuote(target);
    target.append(gap);
    return gap;
  }
  const body = $isSplitBlockNode(target)
    ? target.getChildren().find($isBlockContainer)
    : target;
  if (!$isElementNode(body)) throw new Error('This block holds no blocks');
  const only = body.getChildrenSize() === 1 ? body.getFirstChild() : null;
  body.splice(0, 0, [gap]);
  // The blocks take the place of the empty line a new section starts with.
  if ($isParagraphNode(only) && only.isEmpty()) only.remove(true);
  return gap;
}

/** Splits the list around the gap, so a block fits between its items. */
function $leaveList(gap: ListItemNode): ElementNode {
  const { head, tails } = $cutListAfter(gap);
  const next = $createParagraphNode();
  $insertAllAfter(head, [next, ...tails]);
  const list = listOf(gap);
  gap.remove(true);
  $removeEmptyList(list);
  return next;
}

/** The piece as a list item, when it can be one here. */
function $asItem({ node }: BlockPiece, join: boolean): ListItemNode | null {
  if ($isListItemNode(node)) return node;
  if (!join || !$isParagraphNode(node)) return null;
  return $createListItemNode()
    .setFormat(node.getFormatType())
    .append(...node.getChildren());
}

/** Moves the pieces to one place, in order. Returns the blocks as they ended up. */
export function $placePieces(
  pieces: BlockPiece[],
  place: BlockPlace
): BlockNode[] {
  let gap = $openGap(place);
  let run: ListNode | null = null;
  const moved = new Set(pieces.map(({ node }) => node.getKey()));
  const whole = new Set(
    pieces.flatMap(({ list }) =>
      list && $listBlocks(list).every((item) => moved.has(item.getKey()))
        ? [list.getKey()]
        : []
    )
  );
  const placed = pieces.map((piece): BlockNode => {
    const { node, nested, list } = piece;
    if ($isListItemNode(gap)) {
      const item = $asItem(piece, Boolean(place.join));
      if (item) {
        const isDone = list?.getListType() === 'check' && item.getChecked();
        for (const entry of [item, ...nested]) gap.insertBefore(entry, false);
        // Only a checklist can show that it is done.
        if (isDone) $changeItemType(item, 'check');
        if (!item.is(node)) node.remove(true);
        return item;
      }
      gap = $leaveList(gap);
    }
    if (!list) gap.insertBefore(node, false);
    else {
      const last = gap.getPreviousSibling();
      if (!run?.is(last) || run.getListType() !== list.getListType()) {
        run = $emptyListLike(list);
        if (whole.has(list.getKey())) run.setStart(list.getStart());
        gap.insertBefore(run, false);
      }
      run.append(node, ...nested);
    }
    return node;
  });
  const holder = gap.getParent();
  gap.remove(true);
  if ($isListNode(holder)) $removeEmptyList(holder);
  return placed;
}

/** After a move: a callout without its last block goes away as well. */
export function $tidyLeft(holder: ElementNode | null): void {
  if (!$isCalloutNode(holder) || !holder.isAttached() || !holder.isEmpty()) {
    $tidyHolder(holder);
    return;
  }
  const outer = holder.getParent();
  holder.remove(true);
  $tidyLeft(outer);
}

/**
 * Repairs what is left of a list, column or quote after its blocks went away.
 * An empty column goes away. Any other place without blocks starts over with
 * an empty line, which is returned.
 */
export function $tidyHolder(holder: ElementNode | null): BlockNode | null {
  if (!holder?.isAttached()) return null;
  if ($isListNode(holder)) {
    let outer: ElementNode | null = holder.getParent();
    while ($isListItemNode(outer) || $isListNode(outer))
      outer = outer.getParent();
    $removeEmptyList(holder);
    return $tidyHolder(outer);
  }
  if ($isQuoteNode(holder)) {
    const outer = holder.getParent();
    $settleQuote(holder);
    return holder.isAttached() ? null : $tidyHolder(outer);
  }
  if (!holder.isEmpty() || !$isBlockContainer(holder)) return null;
  if (definitionOf(holder)?.item) {
    const outer = holder.getParent();
    holder.remove(true);
    return $tidyHolder(outer);
  }
  const columns = holder.getParent();
  if ($isSplitLaneNode(holder) && $isColumns(columns)) {
    const outer = columns.getParent();
    $removeColumn(holder);
    return $tidyHolder(outer);
  }
  const line = $createParagraphNode();
  holder.append(line);
  return line;
}
