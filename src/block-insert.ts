import { $isListItemNode, $isListNode } from '@lexical/list';
import { $insertNodeToNearestRoot } from '@lexical/utils';
import {
  $createParagraphNode,
  $createRangeSelection,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';

import { $caretIn } from './block-caret.ts';
import { $changeItemType } from './block-lists.ts';
import { $pieceOf, $placePieces } from './block-place.ts';
import { blockSpecs } from './block-registry.ts';
import { supportsBlock } from './block-support.ts';
import { $blocksByKey, type BlockNode } from './block-tree.ts';
import type { BlockType } from './blocks.ts';

/** Resolve the saved caret before testing which blocks can be inserted here. */
export function $restoreBlockSelection(saved?: BaseSelection | null) {
  // A host can replace the document while a file is uploading.
  if (
    $isRangeSelection(saved) &&
    $getNodeByKey(saved.anchor.key)?.isAttached() &&
    $getNodeByKey(saved.focus.key)?.isAttached()
  ) {
    $setSelection(saved.clone());
  }
  if (!$getSelection()) {
    // A document ending in a table must not default to its last cell.
    const root = $getRoot();
    const last = root.getLastChild();
    if ($isParagraphNode(last)) last.selectEnd();
    else root.select();
  }
}

/** Reuse the empty slash paragraph as the writing line after a block. */
export function $insertDocumentBlock(node: LexicalNode) {
  const selection = $getSelection();
  if ($isRangeSelection(selection) && selection.isCollapsed()) {
    const paragraph = selection.anchor.getNode();
    if ($isParagraphNode(paragraph) && paragraph.isEmpty()) {
      paragraph.insertBefore(node);
      paragraph.select();
      return;
    }
  }
  $insertNodeToNearestRoot(node);
}

/** Creates an empty block of the requested type, ready to be inserted. */
export function $createBlockOfType(type: BlockType) {
  const spec = blockSpecs.find((candidate) => candidate.id === type);
  return spec ? spec.create() : $createParagraphNode();
}

/** Inserts an inserted-only block at the caret, reusing an empty slash line. */
export function insertBlockAtSelection(
  editor: LexicalEditor,
  type: BlockType
): void {
  if (!editor.isEditable() || !supportsBlock(editor, type)) return;
  editor.update(
    () => {
      const node = $createBlockOfType(type);
      $insertDocumentBlock(node);
      node.selectStart();
    },
    { tag: 'heroui-editor:insert-block' }
  );
}

/** Puts a new block right below another one, at the same level. */
function $placeBelow(reference: BlockNode, node: LexicalNode): BlockNode[] {
  const place = { target: reference, side: 'after' } as const;
  if (!$isListNode(node))
    return $isElementNode(node) || $isDecoratorNode(node)
      ? $placePieces([$pieceOf(node)], place)
      : [];
  // Below a list item, a new list is one more item.
  const items = node.getChildren().filter($isListItemNode);
  if (!$isListItemNode(reference)) {
    $placePieces([$pieceOf(node)], place);
    return items;
  }
  const placed = $placePieces(items.map($pieceOf), place);
  for (const item of placed)
    if ($isListItemNode(item)) $changeItemType(item, node.getListType());
  return placed;
}

/** Inserts an empty block after `key` and puts the caret in it. */
export function insertBlockAfter(
  editor: LexicalEditor,
  key: string,
  type: BlockType
): void {
  if (!editor.isEditable() || !supportsBlock(editor, type)) return;
  editor.update(
    () => {
      const [reference] = $blocksByKey([key]);
      if (!reference) return;
      const [block] = $placeBelow(reference, $createBlockOfType(type));
      if (block) $caretIn(block, 'start');
    },
    { tag: [HISTORY_PUSH_TAG, 'heroui-editor:insert-block'] }
  );
}

/**
 * Where an insert that asks for something first goes, such as an image. In a
 * list that is below the whole list.
 */
export function readSelectionBelow(
  editor: LexicalEditor,
  key: NodeKey
): BaseSelection | null {
  return editor.getEditorState().read(() => {
    let block: LexicalNode | undefined = $blocksByKey([key])[0];
    let holder = block?.getParent();
    while (block && ($isListNode(holder) || $isListItemNode(holder))) {
      block = holder;
      holder = holder.getParent();
    }
    if (!block || !holder) return null;
    const index = block.getIndexWithinParent() + 1;
    const selection = $createRangeSelection();
    selection.anchor.set(holder.getKey(), index, 'element');
    selection.focus.set(holder.getKey(), index, 'element');
    return selection;
  });
}
