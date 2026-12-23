import {
  $getSelection,
  $isRangeSelection,
  $isRootNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type PointType,
} from 'lexical';
import {
  $blockAt,
  $blockHolder,
  $blocksByKey,
  $heldBlocks,
  $parentBlock,
  type BlockNode,
} from './block-tree.ts';

/** A range that ends at the very start of a block does not include that block. */
export function $endsBefore(point: PointType, block: LexicalNode): boolean {
  if (point.offset !== 0) return false;
  let node: LexicalNode = point.getNode();
  while (!node.is(block)) {
    if (node.getPreviousSibling()) return false;
    const parent = node.getParent();
    if (!parent) return false;
    node = parent;
  }
  return true;
}

function $withParents(block: BlockNode): BlockNode[] {
  const chain: BlockNode[] = [];
  for (
    let current: BlockNode | null = block;
    current;
    current = $parentBlock(current)
  )
    chain.push(current);
  return chain;
}

/**
 * All blocks from one to the other. When they sit in different places, such as
 * two columns, these are the blocks around them that are next to each other.
 */
export function $blockRange(from: BlockNode, to: BlockNode): BlockNode[] {
  const ends = $withParents(to);
  for (const start of $withParents(from)) {
    const holder = $blockHolder(start);
    if (!holder) return [start];
    const end = ends.find((block) => $blockHolder(block)?.is(holder));
    if (!end) continue;
    const siblings = $heldBlocks(holder);
    const indexes = [start, end].map((block) =>
      siblings.findIndex((sibling) => sibling.is(block))
    );
    return siblings.slice(Math.min(...indexes), Math.max(...indexes) + 1);
  }
  return [from];
}

/** First and last block of every group of neighbors. */
export function $blockRuns(blocks: BlockNode[]): [BlockNode, BlockNode][] {
  const rows = new Map<NodeKey, Map<NodeKey, number>>();
  const runs: [BlockNode, BlockNode][] = [];
  let previous = { holder: '', row: -1 };
  for (const block of blocks) {
    const holder = $blockHolder(block);
    if (!holder) continue;
    const key = holder.getKey();
    const known =
      rows.get(key) ??
      new Map($heldBlocks(holder).map((entry, row) => [entry.getKey(), row]));
    rows.set(key, known);
    const row = known.get(block.getKey()) ?? -1;
    const run = runs.at(-1);
    if (run && previous.holder === key && row === previous.row + 1)
      run[1] = block;
    else runs.push([block, block]);
    previous = { holder: key, row };
  }
  return runs;
}

/** The block of a point, also of one between two blocks, as beside an image. */
function $blockOf(point: PointType, back = 0) {
  const node = point.getNode();
  if (!$isRootNode(node)) return $blockAt(node);
  const child = node.getChildAtIndex(Math.max(0, point.offset - back));
  return $blockAt(child ?? node.getLastChild());
}

/** The blocks that the selection touches, in reading order. */
export function $selectionBlocks(): BlockNode[] {
  const selection = $getSelection();
  if (!selection) return [];
  if (!$isRangeSelection(selection)) {
    const blocks = selection.getNodes().map($blockAt);
    return $blocksByKey(
      blocks.flatMap((block) => (block ? [block.getKey()] : []))
    );
  }
  const { anchor, focus } = selection;
  const [start, end] = selection.isBackward()
    ? [focus, anchor]
    : [anchor, focus];
  const from = $blockOf(start);
  const to = $blockOf(end, selection.isCollapsed() ? 0 : 1);
  if (!from || !to) return [];
  const range = $blockRange(from, to);
  const last = range[range.length - 1];
  return range.length > 1 && $endsBefore(end, last)
    ? range.slice(0, -1)
    : range;
}

/** Keys for the block commands, such as `moveBlocks(editor, keys, 'up')`. */
export function getSelectedBlockKeys(editor: LexicalEditor): NodeKey[] {
  return editor
    .getEditorState()
    .read(() => $selectionBlocks().map((block) => block.getKey()));
}
