import { $insertList, $isListItemNode, type ListType } from '@lexical/list';
import { $isTableSelection } from '@lexical/table';
import {
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  type BaseSelection,
  FORMAT_TEXT_COMMAND,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type PointType,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

import { $keepSelection } from './block-caret.ts';
import {
  $blockTypeOf,
  $convertBlocks,
  $isConvertible,
  $isTextBlock,
} from './block-convert.ts';
import { $endsBefore, $selectionBlocks } from './block-range.ts';
import { blockSpec, blockSpecs } from './block-registry.ts';
import { $isBlockSelection, $selectedBlocks } from './block-selection.ts';
import { supportsBlock } from './block-support.ts';
import { $standingBlock, type BlockNode } from './block-tree.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { $isCodeGroupNode } from './code-group-node.ts';
import { definedSpec } from './defined-specs.ts';
import { ensureSelection } from './ensure-selection.ts';
import { $selectedCaption } from './image-query.ts';
import { $isSplitBlockNode } from './split-block.ts';
import { $insideSplitLane } from './split-block-keys.ts';

export function toggleInlineFormat(
  editor: LexicalEditor,
  format: InlineFormat
): void {
  if (!editor.isEditable()) return;
  ensureSelection(editor);
  editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
}

/** Clear only the selected characters. Keep links and block structure intact. */
export function clearInlineFormatting(editor: LexicalEditor): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isTableSelection(selection)) {
        for (const node of selection.getNodes())
          if ($isTextNode(node)) node.setFormat(0).setStyle('');
        return;
      }
      if (!$isRangeSelection(selection)) return;
      if (!selection.isCollapsed()) {
        for (const node of selection.extract()) {
          if ($isTextNode(node)) node.setFormat(0).setStyle('');
        }
      }
      selection.setFormat(0);
      selection.setStyle('');
    },
    { tag: HISTORY_PUSH_TAG }
  );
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

/** Reads the type of the first selected block. Must run inside `editor.read`. */
export function readBlockType(): BlockType {
  return $readSelectedBlocks().type;
}

const $isPlainBlock = (block: LexicalNode) =>
  $isTextBlock(block) || $isCodeGroupNode(block);

const listTypes: Record<string, ListType> = {
  bullet: 'bullet',
  number: 'number',
  check: 'check',
};

/**
 * What Lexical would take apart: it dissolves columns and sections to make a
 * list, and starts to count again below an item that leaves its list.
 */
function $blocksToConvert(
  selection: BaseSelection,
  type: BlockType
): BlockNode[] | null {
  if (!$isRangeSelection(selection)) return null;
  const blocks = $selectionBlocks();
  if (type in listTypes)
    return blocks.some($isSplitBlockNode)
      ? blocks.filter((block) => !$isSplitBlockNode(block))
      : null;
  const isPlain = type === 'paragraph' || /^h\d$/.test(type);
  if (!blocks.length || !blocks.every($isListItemNode)) return null;
  return isPlain || blocks.length === 1 ? blocks : null;
}

/**
 * Applies a block type to every block in the selection. The selected text,
 * its inline formatting and the scroll position stay as they were, and one
 * undo brings the previous blocks back.
 */
export function setBlockType(editor: LexicalEditor, type: BlockType): void {
  const spec = blockSpec(type) ?? definedSpec(editor, type);
  if (!spec || !editor.isEditable() || !supportsBlock(editor, type)) return;
  if (!spec.transform && !spec.command) return;
  ensureSelection(editor);
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isBlockSelection(selection)) {
        $keepSelection(() => $convertBlocks($selectedBlocks(), type));
        return;
      }
      // A caption is always one line of text.
      if ($selectedCaption()) return;
      const blocks = $selectionBlocks();
      const isInLane = $insideSplitLane();
      if (isInLane || blocks.some($isCodeGroupNode)) {
        // Lexical would replace all columns, or put code into a list. A title
        // keeps its type.
        if (!isInLane || blocks.every($isPlainBlock))
          $keepSelection(() => $convertBlocks(blocks, type));
        return;
      }
      if (!selection) return;
      const own = $blocksToConvert(selection, type);
      if (own) $keepSelection(() => $convertBlocks(own, type));
      else if (type in listTypes) $insertList(listTypes[type]);
      else if (spec.transform) spec.transform(selection);
      else if (spec.command) editor.dispatchCommand(spec.command, undefined);
    },
    { tag: [HISTORY_PUSH_TAG, SKIP_SCROLL_INTO_VIEW_TAG] }
  );
}
