import {
  $isListItemNode,
  $isListNode,
  type ListItemNode,
  type ListNode,
} from '@lexical/list';
import {
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
} from '@lexical/table';
import {
  $getNodeByKey,
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  $isRootNode,
  type DecoratorNode,
  type ElementNode,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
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
  return !(
    $isTableNode(node) ||
    $isTableRowNode(node) ||
    $isTableCellNode(node)
  );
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
  for (const child of list.getChildren()) {
    if (!$isListItemNode(child)) continue;
    if (!$isNestingItem(child)) items.push(child);
    // Items nested under nothing count as one level up.
    else if (items.length === 0) items.push(...$nestedBlocks(child));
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
    if ($isListNode(child)) return $listBlocks(child);
    return $isElementNode(child) || $isDecoratorNode(child) ? [child] : [];
  });
}

/** Blocks one level below a block. */
export function $childBlocks(block: LexicalNode): BlockNode[] {
  if (!$isSplitBlockNode(block)) return $heldBlocks(block);
  return block.getChildren().flatMap($heldBlocks);
}

/** The container or the list item that holds a block. */
export function $blockHolder(block: LexicalNode): ElementNode | null {
  let list = block.getParent();
  if (!$isListNode(list)) return list;
  let wrapper = list.getParent();
  while ($isListItemNode(wrapper)) {
    let owner = wrapper.getPreviousSibling();
    while ($isNestingItem(owner)) owner = owner.getPreviousSibling();
    if ($isListItemNode(owner)) return owner;
    list = wrapper.getParent();
    wrapper = list?.getParent() ?? null;
  }
  return wrapper;
}

/** The block around a block, or null at the top of the document. */
export function $parentBlock(block: LexicalNode): BlockNode | null {
  const holder = $blockHolder(block);
  if (!holder || $isRootNode(holder)) return null;
  if (!$isSplitLaneNode(holder)) return holder;
  const parent = holder.getParent();
  return $isSplitBlockNode(parent) ? parent : null;
}

/** Innermost block around a node, or null outside the document. */
export function $blockAt(node: LexicalNode | null): BlockNode | null {
  if (!node) return null;
  const [root, ...path] = [node, ...node.getParents()].reverse();
  if (!$isRootNode(root)) return null;
  let block: BlockNode | null = null;
  for (const current of path) {
    if ($isListNode(current) || $isNestingItem(current)) continue;
    if ($isSplitLaneNode(current)) {
      if ($isBlockContainer(current)) continue;
      break;
    }
    if (!$isElementNode(current) && !$isDecoratorNode(current)) break;
    block = current;
    if (!$isSplitBlockNode(current) && !$isBlockContainer(current)) break;
  }
  const last = path.at(-1);
  // The pointer can sit on the list itself, between two of its items.
  return block ?? ($isListNode(last) ? ($listBlocks(last)[0] ?? null) : null);
}

/** True when `block` is `ancestor` or sits somewhere inside it. */
export function $isWithinBlock(
  block: LexicalNode,
  ancestor: LexicalNode
): boolean {
  let current: LexicalNode | null = block;
  while (current) {
    if (current.is(ancestor) || ancestor.isParentOf(current)) return true;
    current = $parentBlock(current);
  }
  return false;
}

/** Every block in reading order, each one before what it holds. */
export function $allBlocks(visibleOnly = false): BlockNode[] {
  const found: BlockNode[] = [];
  const visit = (block: BlockNode) => {
    found.push(block);
    if (visibleOnly && $isSplitBlockNode(block) && !block.isOpen()) return;
    $childBlocks(block).forEach(visit);
  };
  $heldBlocks($getRoot()).forEach(visit);
  return found;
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
