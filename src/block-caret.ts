import {
  $createNodeSelection,
  $createParagraphNode,
  $createRangeSelection,
  $getNodeByKey,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  type NodeKey,
} from 'lexical';
import { $pieceOf, $placePieces } from './block-place.ts';
import { $isBlockSelection, $selectBlocks } from './block-selection.ts';
import { $blocksByKey, $isWithinBlock, type BlockNode } from './block-tree.ts';
import { $isSplitBlockNode, $splitLanes } from './split-block.ts';

/** Puts the caret at one end of a block. Images and the like get selected. */
export function $caretIn(block: BlockNode, end: 'start' | 'end'): void {
  if ($isDecoratorNode(block)) {
    const selection = $createNodeSelection();
    selection.add(block.getKey());
    $setSelection(selection);
    return;
  }
  const text = $isSplitBlockNode(block) ? $splitLanes(block)[0] : block;
  if (end === 'start') text.selectStart();
  else text.selectEnd();
}

/** Puts the caret in a new line below a block, at the same level. */
export function $writeBelow(block: BlockNode): BlockNode {
  const [line] = $placePieces([$pieceOf($createParagraphNode())], {
    target: block,
    side: 'after',
    join: true,
  });
  $caretIn(line, 'start');
  return line;
}

const $isInside = (key: NodeKey, blocks: BlockNode[]) => {
  const node = $getNodeByKey(key);
  return Boolean(
    node?.isAttached() && blocks.some((block) => $isWithinBlock(node, block))
  );
};

/** Puts a text selection back if its text is still in one of the blocks. */
function $restoreRange(
  before: BaseSelection | null,
  blocks: BlockNode[]
): boolean {
  if (!$isRangeSelection(before)) return false;
  const { anchor, focus } = before;
  if (!$isInside(anchor.key, blocks) || !$isInside(focus.key, blocks))
    return false;
  const range = $createRangeSelection();
  range.anchor.set(anchor.key, anchor.offset, anchor.type);
  range.focus.set(focus.key, focus.offset, focus.type);
  range.setFormat(before.format);
  range.setStyle(before.style);
  $setSelection(range);
  return true;
}

/**
 * Runs a change that returns the blocks it leaves behind. Selected blocks stay
 * selected and a caret keeps its place in the text. A caret that was somewhere
 * else goes to the start of the first block.
 */
export function $keepSelection(change: () => BlockNode[]): void {
  const before = $getSelection()?.clone() ?? null;
  const upward =
    $isBlockSelection(before) &&
    before.head !== before.anchor &&
    $blocksByKey(before._nodes)[0]?.getKey() === before.head;
  const blocks = change();
  if (blocks.length === 0) return;
  if (upward) $selectBlocks(blocks, blocks.at(-1), blocks[0]);
  else if ($isBlockSelection(before)) $selectBlocks(blocks);
  else if (!$restoreRange(before, blocks)) $caretIn(blocks[0], 'start');
}

/** Puts the caret in `copy` where it is in `original`. */
export function $caretInCopy(original: BlockNode, copy: BlockNode): void {
  const selection = $getSelection();
  const focus = $isRangeSelection(selection) ? selection.focus : null;
  if (focus && $isElementNode(original) && $isElementNode(copy)) {
    const index = original
      .getAllTextNodes()
      .findIndex((text) => text.getKey() === focus.key);
    const text = copy.getAllTextNodes()[index];
    if (text) {
      text.select(focus.offset, focus.offset);
      return;
    }
  }
  $caretIn(copy, 'end');
}
