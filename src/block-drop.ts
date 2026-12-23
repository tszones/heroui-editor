import { $isListItemNode } from '@lexical/list';
import {
  $getEditor,
  $getNodeByKey,
  $isParagraphNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { $isWithinBlock } from './block-around.ts';
import { $addColumn, $isColumns } from './block-columns.ts';
import { $moveBlocks, editBlocks } from './block-edit.ts';
import type { BlockPlace } from './block-place.ts';
import type { DraggedBlocks, DropPlace } from './block-spot.ts';
import { $blocksByKey, $isTitledBlock, type BlockNode } from './block-tree.ts';
import { isFormatAllowed } from './format-access.ts';
import { $isImageNode } from './image-query.ts';
import { $rowBeside } from './image-row-move.ts';

/** What decides where the blocks behind `keys` can go. */
export function readDraggedBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): DraggedBlocks & { hasColumns: boolean } {
  return editor.getEditorState().read(() => {
    const blocks = $blocksByKey(keys);
    const kind = blocks.every($isListItemNode)
      ? 'items'
      : blocks.every(
            (block) => $isListItemNode(block) || $isParagraphNode(block)
          )
        ? 'lines'
        : blocks.every($isImageNode) && isFormatAllowed(editor, 'imageLayout')
          ? 'images'
          : 'other';
    return {
      keys: new Set(blocks.map((block) => block.getKey())),
      kind,
      hasColumns: blocks.some($isColumns),
    };
  });
}

function $openPlace(
  target: LexicalNode,
  { side, join }: DropPlace,
  blocks: BlockNode[]
): BlockPlace | null {
  if (side === 'start' || side === 'end') {
    if (
      isFormatAllowed($getEditor(), 'imageLayout') &&
      $rowBeside(blocks, target)
    )
      return {
        target,
        side: side === 'start' ? 'before' : 'after',
        beside: true,
      };
    const column = $addColumn(target, side);
    return column && { target: column, side: 'inside' };
  }
  // Blocks that go into a closed section must not vanish.
  if (side === 'inside' && $isTitledBlock(target)) target.setOpen(true);
  return { target, side, join };
}

/**
 * Moves blocks to a place in the document, into a new column or into another
 * block. One step to undo. Returns the blocks as they ended up.
 */
export function dropBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>,
  drop: DropPlace
): NodeKey[] {
  let placed: BlockNode[] = [];
  editBlocks(editor, keys, (blocks) => {
    const target = $getNodeByKey(drop.target);
    if (!target?.isAttached()) return;
    if (blocks.some((block) => $isWithinBlock(target, block))) return;
    const place = $openPlace(target, drop, blocks);
    if (place) placed = $moveBlocks(blocks, place);
  });
  // The page has to show the result before the next frame.
  editor.update(() => undefined, { discrete: true });
  return placed.map((block) => block.getKey());
}
