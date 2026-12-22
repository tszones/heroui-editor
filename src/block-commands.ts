import { $insertList, type ListType } from '@lexical/list';
import {
  $getSelection,
  $isRangeSelection,
  $isRootOrShadowRoot,
  $isTextNode,
  FORMAT_TEXT_COMMAND,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type PointType,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

import { blockSpec, blockSpecs, supportsBlock } from './block-registry.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { $insideSplitLane } from './split-block-keys.ts';

export function toggleInlineFormat(
  editor: LexicalEditor,
  format: InlineFormat
): void {
  if (editor.isEditable()) editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
}

/** Clear only the selected characters. Keep links and block structure intact. */
export function clearInlineFormatting(editor: LexicalEditor): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const selection = $getSelection();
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

function $topLevelBlock(node: LexicalNode): LexicalNode {
  return $isRootOrShadowRoot(node) ? node : node.getTopLevelElementOrThrow();
}

/** A range that ends at the very start of a block does not include that block. */
function endsBefore(point: PointType, block: LexicalNode): boolean {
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

export interface SelectedBlocks {
  /** Type of the first block. */
  type: BlockType;
  /** The blocks have different types. */
  mixed: boolean;
  /** The selection starts and ends in the same top-level block. */
  single: boolean;
}

/** The first block of a range spanning several blocks, and whether they differ. */
function $rangeBlocks(start: PointType, end: PointType): SelectedBlocks {
  const first = $topLevelBlock(start.getNode());
  const last = $topLevelBlock(end.getNode());
  const type = blockTypeOf(first);
  if (first.is(last)) return { type, mixed: false, single: true };
  const lastIncluded = !endsBefore(end, last);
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
  if (!$isRangeSelection(selection))
    return { type: 'paragraph', mixed: false, single: true };
  const { anchor, focus } = selection;
  if (selection.isCollapsed())
    return {
      type: blockTypeOf($topLevelBlock(anchor.getNode())),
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

const listTypes: Record<string, ListType> = {
  bullet: 'bullet',
  number: 'number',
  check: 'check',
};

/**
 * Applies a block type to every block in the selection. The selected text,
 * its inline formatting and the scroll position stay as they were, and one
 * undo brings the previous blocks back.
 */
export function applyBlockType(editor: LexicalEditor, type: BlockType): void {
  const spec = blockSpec(type);
  if (!spec || !editor.isEditable() || !supportsBlock(editor, type)) return;
  if (!spec.transform && !spec.command) return;
  editor.update(
    () => {
      // Converting a lane's text would replace the whole split block.
      if ($insideSplitLane()) return;
      const selection = $getSelection();
      if (!selection) return;
      if (type in listTypes) $insertList(listTypes[type]);
      else spec.transform?.(selection);
    },
    { tag: [HISTORY_PUSH_TAG, SKIP_SCROLL_INTO_VIEW_TAG] }
  );
}
