import { $isListItemNode, $isListNode } from '@lexical/list';
import {
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  $isRootNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import {
  $childBlocks,
  $heldBlocks,
  $isBlockContainer,
  $isNestingItem,
  $isOwnTitle,
  $listBlocks,
  type BlockNode,
} from './block-tree.ts';
import { $isSplitBlockNode, $isSplitLaneNode } from './split-block.ts';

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
    if ($isOwnTitle(current)) break;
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
