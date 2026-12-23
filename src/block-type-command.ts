import { $insertList, $isListItemNode, type ListType } from '@lexical/list';
import {
  $getSelection,
  $isRangeSelection,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { $keepSelection } from './block-caret.ts';
import { $convertBlocks } from './block-convert.ts';
import { blockSpec } from './block-registry.ts';
import { $selectionBlocks } from './block-runs.ts';
import { supportsBlock } from './block-support.ts';
import type { BlockNode } from './block-tree.ts';
import { $isTextBlock } from './block-type-of.ts';
import type { BlockType } from './blocks.ts';
import { $isCodeGroupNode } from './code-group-node.ts';
import { definedSpec } from './defined-specs.ts';
import { ensureSelection } from './ensure-selection.ts';
import { $selectedCaption } from './image-caption-selected.ts';
import { $isBlockSelection, $selectedBlocks } from './selected-blocks.ts';
import { $isSplitBlockNode } from './split-block.ts';
import { $insideSplitLane } from './split-block-keys.ts';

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
