import {
  $isListItemNode,
  $isListNode,
  type ListItemNode,
  type ListNode,
} from '@lexical/list';
import { $isHeadingNode } from '@lexical/rich-text';
import {
  $getNodeByKey,
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  $isRootNode,
  $isRootOrShadowRoot,
  type DecoratorNode,
  type ElementNode,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { definitionOf } from './block-node.ts';
import {
  $isSplitBlockNode,
  $isSplitLaneNode,
  type SplitBlockNode,
  type SplitLaneNode,
} from './split-block.ts';

/**
 * What the handle picks up: a paragraph, a table, an image, a whole set of
 * columns, or one list item together with everything nested under it.
 */
export type BlockNode = ElementNode | DecoratorNode<unknown>;

/** A card or a collapsible section: a title with blocks below it. */
export function $isTitledBlock(
  node: LexicalNode | null | undefined
): node is SplitBlockNode {
  return (
    $isSplitBlockNode(node) &&
    (node.getLayout() === 'card' || node.getLayout() === 'collapsible')
  );
}

/** The title belongs to its block. */
export const $isTitleLane = (lane: SplitLaneNode): boolean =>
  lane.getLatest().__lane === 'first' && $isTitledBlock(lane.getParent());

/** By name: the table package is large, and most editors have no tables. */
const tableTypes = new Set(['table', 'tablerow', 'tablecell']);

/** The heading that a block from `extensions` starts with belongs to it too. */
export const $isOwnTitle = (node: LexicalNode): boolean =>
  $isHeadingNode(node) &&
  !node.getPreviousSibling() &&
  definitionOf(node.getParent())?.title !== undefined;

/**
 * Holds blocks of its own: the document, a column, the body of a card, a quote
 * with blocks in it, or a host node that is a shadow root. A table is one block.
 */
export function $isBlockContainer(
  node: LexicalNode | null | undefined
): node is ElementNode {
  if ($isRootNode(node)) return true;
  if ($isSplitLaneNode(node)) return !$isTitleLane(node);
  if (!$isElementNode(node) || !node.isShadowRoot()) return false;
  // Lexical counts all three parts of a table as shadow roots.
  return !tableTypes.has(node.getType());
}

/** A cell holds Markdown blocks even though the handle moves the entire table. */
export const $acceptsBlockShortcut = (node: LexicalNode | null) =>
  node?.getType() === 'tablecell' || $isBlockContainer(node);

/**
 * The block around a node, as the document, a column or a quote holds it. A list
 * is one block here. What holds blocks itself comes back unchanged.
 */
export function $standingBlock(node: LexicalNode): LexicalNode {
  let block = node;
  for (;;) {
    const holder: LexicalNode | null = block.getParent();
    if (!holder || $isRootOrShadowRoot(block) || $isBlockContainer(block))
      return block;
    if ($isRootOrShadowRoot(holder) || $isBlockContainer(holder)) return block;
    block = holder;
  }
}

/** Lexical nests a list inside an extra item that has no text of its own. */
export function $isNestingItem(
  node: LexicalNode | null | undefined
): node is ListItemNode {
  return $isListItemNode(node) && $isListNode(node.getFirstChild());
}

/** The extra items right after `item` that hold what is nested under it. */
export function $nestingItems(item: LexicalNode): ListItemNode[] {
  const nested: ListItemNode[] = [];
  let next = item.getNextSibling();
  while ($isNestingItem(next)) {
    nested.push(next);
    next = next.getNextSibling();
  }
  return nested;
}

/** The items of a list, without what is nested under them. */
export function $listBlocks(list: ListNode): ListItemNode[] {
  const items: ListItemNode[] = [];
  let hasOwner = false;
  for (const child of list.getChildren()) {
    if (!$isListItemNode(child)) continue;
    if (!$isNestingItem(child)) {
      items.push(child);
      hasOwner = true;
      // Items nested under nothing count as one level up.
    } else if (!hasOwner) items.push(...$nestedBlocks(child));
  }
  return items;
}

const $nestedBlocks = (item: ListItemNode) =>
  item.getChildren().filter($isListNode).flatMap($listBlocks);

/** Blocks held directly by a container, or nested under a list item. */
export function $heldBlocks(holder: LexicalNode): BlockNode[] {
  if ($isListItemNode(holder))
    return $nestingItems(holder).flatMap($nestedBlocks);
  if (!$isBlockContainer(holder)) return [];
  return holder.getChildren().flatMap((child): BlockNode[] => {
    if ($isOwnTitle(child)) return [];
    if ($isListNode(child)) return $listBlocks(child);
    return $isElementNode(child) || $isDecoratorNode(child) ? [child] : [];
  });
}

/** Blocks one level below a block. */
export function $childBlocks(block: LexicalNode): BlockNode[] {
  if (!$isSplitBlockNode(block)) return $heldBlocks(block);
  return block.getChildren().flatMap($heldBlocks);
}

/**
 * The blocks behind `keys` in reading order. A block inside another listed
 * block is left out, because it already comes along.
 */
export function $blocksByKey(keys: Iterable<NodeKey>): BlockNode[] {
  const wanted = new Set(keys);
  if (wanted.size === 1) {
    const node = $getNodeByKey([...wanted][0]);
    const known = $isElementNode(node) || $isDecoratorNode(node);
    return known && node.isAttached() && !$isRootNode(node) ? [node] : [];
  }
  const found: BlockNode[] = [];
  const visit = (block: BlockNode) => {
    if (wanted.has(block.getKey())) found.push(block);
    else $childBlocks(block).forEach(visit);
  };
  $heldBlocks($getRoot()).forEach(visit);
  return found;
}
