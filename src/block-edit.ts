import { $isListNode } from '@lexical/list';
import {
  $addUpdateTag,
  $getSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import {
  $allBlocks,
  $blockHolder,
  $isWithinBlock,
  $parentBlock,
} from './block-around.ts';
import { $caretInCopy, $keepSelection } from './block-caret.ts';
import { $convertBlocks } from './block-convert.ts';
import {
  BLOCKS_DELETED_TAG,
  BLOCKS_DUPLICATED_TAG,
  BLOCKS_MOVED_TAG,
} from './block-edit-tags.ts';
import { $paintBlocks, type BlockPaint } from './block-paint-commands.ts';
import {
  $copyPiece,
  $pieceOf,
  $placePieces,
  $tidyHolder,
  $tidyLeft,
  type BlockPlace,
} from './block-place.ts';
import { $selectBlocks } from './block-selection.ts';
import {
  $blocksByKey,
  $heldBlocks,
  $isTitledBlock,
  type BlockNode,
} from './block-tree.ts';
import type { BlockType } from './blocks.ts';
import { $caretIn } from './caret-in.ts';
import {
  $alongRow,
  $copyAroundRows,
  $placeAroundRows,
} from './image-row-move.ts';
import { $isBlockSelection } from './selected-blocks.ts';
import { $isSplitBlockNode } from './split-block.ts';

export type MoveDirection = 'up' | 'down';

/** One change to the blocks behind `keys`, and one step to undo. */
export function editBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>,
  change: (blocks: BlockNode[]) => void
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const blocks = $blocksByKey(keys);
      if (blocks.length > 0) change(blocks);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}

/** Moves blocks to one place, in reading order. Returns them as they end up. */
export function $moveBlocks(
  blocks: BlockNode[],
  place: BlockPlace
): BlockNode[] {
  if (blocks.some((block) => $isWithinBlock(place.target, block))) return [];
  $addUpdateTag(BLOCKS_MOVED_TAG);
  let placed: BlockNode[] = [];
  $keepSelection(() => {
    const holders = blocks.map((block) => block.getParent());
    placed = $placeAroundRows(blocks, place, (at) =>
      $placePieces(blocks.map($pieceOf), at)
    );
    holders.forEach($tidyLeft);
    return placed;
  });
  return placed;
}

/**
 * One step up or down: past the next block, or out of the column, quote or
 * list item that holds the blocks. Null at the edge of the document.
 */
export function $stepPlace(
  blocks: BlockNode[],
  direction: MoveDirection
): BlockPlace | null {
  const up = direction === 'up';
  const side = up ? 'before' : 'after';
  const edge = up ? blocks[0] : blocks[blocks.length - 1];
  const target = $isListNode(edge)
    ? up
      ? edge.getPreviousSibling()
      : edge.getNextSibling()
    : $siblingBlock(edge, up ? -1 : 1);
  const next = target ?? $parentBlock(edge);
  return next && { target: next, side };
}

function $siblingBlock(block: BlockNode, step: 1 | -1): BlockNode | undefined {
  const holder = $blockHolder(block);
  const siblings = holder ? $heldBlocks(holder) : [];
  return siblings[siblings.findIndex((entry) => entry.is(block)) + step];
}

/** Moves blocks one step up or down, past the next block or out of a list. */
export function moveBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>,
  direction: MoveDirection
): void {
  editBlocks(editor, keys, (blocks) => {
    const place = $alongRow(blocks, $stepPlace(blocks, direction));
    if (place) $moveBlocks(blocks, place);
  });
}

/** Puts a copy of the blocks right below them. */
export function duplicateBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): void {
  editBlocks(editor, keys, (blocks) => {
    $addUpdateTag(BLOCKS_DUPLICATED_TAG);
    const copies = $copyAroundRows(blocks, (place) =>
      $placePieces(
        blocks.map((block) => $copyPiece($pieceOf(block))),
        place
      )
    );
    if ($isBlockSelection($getSelection())) $selectBlocks(copies);
    else $caretInCopy(blocks[0], copies[0]);
  });
}

/** Where the caret goes once `blocks` are gone. */
function $neighborOf(
  blocks: BlockNode[]
): { block: BlockNode; end: 'start' | 'end' } | null {
  const visible = $allBlocks(true);
  const first = visible.findIndex((block) => block.is(blocks[0]));
  if (first === -1) {
    // In a closed section: its title.
    const shown = visible.findLast((block) => $isWithinBlock(blocks[0], block));
    return shown ? { block: shown, end: 'end' } : null;
  }
  const previous = visible[first - 1];
  // A set of columns has no text of its own to go back to.
  if (previous && (!$isSplitBlockNode(previous) || $isTitledBlock(previous)))
    return { block: previous, end: 'end' };
  const next = visible
    .slice(first)
    .find((block) => !blocks.some((gone) => $isWithinBlock(block, gone)));
  return next ? { block: next, end: 'start' } : null;
}

/** Deletes blocks. The caret goes to the end of the block above. */
export function deleteBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): void {
  editBlocks(editor, keys, (blocks) => {
    $addUpdateTag(BLOCKS_DELETED_TAG);
    const neighbor = $neighborOf(blocks);
    const pieces = blocks.map($pieceOf);
    const holders = blocks.map((block) => block.getParent());
    // A quote left with one paragraph takes its text, and the paragraph goes.
    const places = neighbor
      ? [neighbor.block, ...neighbor.block.getParents()]
      : [];
    // Without its nested items first, Lexical would give them to the item above.
    for (const { node, nested } of pieces)
      for (const gone of [...nested, node]) gone.remove(true);
    const line = holders.map($tidyHolder).find(Boolean);
    const place = line ?? places.find((block) => block.isAttached());
    if (place) $caretIn(place, line ? 'start' : (neighbor?.end ?? 'end'));
  });
}

/** Turns the blocks into another type. Tables, images and columns stay. */
export function convertBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>,
  type: BlockType
): void {
  editBlocks(editor, keys, (blocks) =>
    $keepSelection(() => $convertBlocks(blocks, type))
  );
}

/** Colors all text in the blocks. An empty value goes back to the theme. */
export function paintBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>,
  paint: BlockPaint
): void {
  editBlocks(editor, keys, (blocks) => $paintBlocks(blocks, paint));
}
