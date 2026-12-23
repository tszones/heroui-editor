import { $getRoot, $getSelection } from 'lexical';
import {
  $allBlocks,
  $blockHolder,
  $isWithinBlock,
  $parentBlock,
} from './block-around.ts';
import { $blockRange } from './block-runs.ts';
import { $selectBlocks } from './block-selection.ts';
import {
  $blocksByKey,
  $heldBlocks,
  $isBlockContainer,
  type BlockNode,
} from './block-tree.ts';
import { $isBlockSelection, $selectedBlocks } from './selected-blocks.ts';
import { $isSplitLaneNode } from './split-block.ts';

export type BlockStep = 'up' | 'down' | 'left' | 'right' | 'first' | 'last';

/** The block at the same place in the column to the left or right. */
function $beside(block: BlockNode, step: 1 | -1): BlockNode | null {
  for (
    let inner: BlockNode | null = block;
    inner;
    inner = $parentBlock(inner)
  ) {
    const holder = $blockHolder(inner);
    if (!$isSplitLaneNode(holder)) continue;
    const lane =
      step === 1 ? holder.getNextSibling() : holder.getPreviousSibling();
    if (!$isBlockContainer(lane)) continue;
    const row = $heldBlocks(holder).findIndex((entry) => entry.is(inner));
    const blocks = $heldBlocks(lane);
    return blocks[row] ?? blocks.at(-1) ?? null;
  }
  return null;
}

/** Selects one block, a step away from the selected ones. */
export function $stepSelection(step: BlockStep): void {
  const blocks = $selectedBlocks();
  if (blocks.length === 0) return;
  const backward = step === 'up' || step === 'left';
  const edge = backward ? blocks[0] : blocks[blocks.length - 1];
  const visible = $allBlocks(true);
  const index = visible.findIndex((block) => block.is(edge));
  const beside =
    step === 'left' || step === 'right'
      ? $beside(edge, backward ? -1 : 1)
      : null;
  const next =
    step === 'first'
      ? visible[0]
      : step === 'last'
        ? visible.at(-1)
        : // The block can sit in a section that was closed in the meantime.
          index === -1
          ? $parentBlock(edge)
          : (beside ?? visible[index + (backward ? -1 : 1)]);
  $selectBlocks([next ?? edge]);
}

/**
 * Moves the end of the selection by one block. Past the last block of a
 * column, a section or a list item, the whole of it gets selected.
 */
export function $extendSelection(step: 'up' | 'down' | 'first' | 'last'): void {
  const selection = $getSelection();
  if (!$isBlockSelection(selection)) return;
  const selected = $selectedBlocks();
  const [anchor = selected[0]] = $blocksByKey([selection.anchor]);
  const [head = selected.at(-1)] = $blocksByKey([selection.head]);
  if (!anchor || !head) return;
  const edge = $blockRange(anchor, head).find((block) =>
    $isWithinBlock(head, block)
  );
  const holder = edge && $blockHolder(edge);
  if (!edge || !holder) return;
  const siblings = $heldBlocks(holder);
  const index = siblings.findIndex((block) => block.is(edge));
  const next =
    step === 'first'
      ? $heldBlocks($getRoot())[0]
      : step === 'last'
        ? $heldBlocks($getRoot()).at(-1)
        : (siblings[index + (step === 'up' ? -1 : 1)] ?? $parentBlock(edge));
  if (next) $selectBlocks($blockRange(anchor, next), anchor, next);
}

/** Selects every block of the document. */
export function $selectAllBlocks(): void {
  $selectBlocks($heldBlocks($getRoot()));
}
