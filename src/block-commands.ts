import {
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  type PointType,
} from 'lexical';
import { $endsBefore } from './block-range.ts';
import { blockSpecs } from './block-registry.ts';
import { $standingBlock } from './block-tree.ts';
import { $blockTypeOf, $isConvertible } from './block-type-of.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { ensureSelection } from './ensure-selection.ts';
import { $isBlockSelection, $selectedBlocks } from './selected-blocks.ts';

export function toggleInlineFormat(
  editor: LexicalEditor,
  format: InlineFormat
): void {
  if (!editor.isEditable()) return;
  ensureSelection(editor);
  editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
}

function blockTypeOf(block: LexicalNode): BlockType {
  for (const spec of blockSpecs) {
    if (spec.matches(block)) return spec.id;
  }
  return 'paragraph';
}

export interface SelectedBlocks {
  /** Type of the first block. */
  type: BlockType;
  /** The blocks have different types. */
  mixed: boolean;
  /** The selection starts and ends in the same block. A list is one block. */
  single: boolean;
}

/** The first block of a range spanning several blocks, and whether they differ. */
function $rangeBlocks(start: PointType, end: PointType): SelectedBlocks {
  const first = $standingBlock(start.getNode());
  const last = $standingBlock(end.getNode());
  const type = blockTypeOf(first);
  if (first.is(last)) return { type, mixed: false, single: true };
  const lastIncluded = !$endsBefore(end, last);
  for (
    let block = first.getNextSibling();
    block;
    block = block.getNextSibling()
  ) {
    const isLast = block.is(last);
    if ((!isLast || lastIncluded) && blockTypeOf(block) !== type)
      return { type, mixed: true, single: false };
    if (isLast) break;
  }
  return { type, mixed: false, single: false };
}

/** Block type under the selection, and whether it covers different types. */
export function $readSelectedBlocks(): SelectedBlocks {
  const selection = $getSelection();
  if ($isBlockSelection(selection)) {
    const blocks = $selectedBlocks();
    const types = blocks.filter($isConvertible).map($blockTypeOf);
    return {
      type: types[0] ?? 'paragraph',
      mixed: new Set(types).size > 1,
      single: blocks.length === 1,
    };
  }
  if (!$isRangeSelection(selection))
    return { type: 'paragraph', mixed: false, single: true };
  const { anchor, focus } = selection;
  if (selection.isCollapsed())
    return {
      type: blockTypeOf($standingBlock(anchor.getNode())),
      mixed: false,
      single: true,
    };
  return selection.isBackward()
    ? $rangeBlocks(focus, anchor)
    : $rangeBlocks(anchor, focus);
}
