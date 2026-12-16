import { $insertNodeToNearestRoot } from '@lexical/utils';
import {
  $createParagraphNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isRootNode,
  $setSelection,
  type BaseSelection,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';

import { blockSpecs, supportsBlock } from './block-registry.ts';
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

/** Inserts an empty block after `key` and puts the caret in it. */
export function insertBlockAfter(
  editor: LexicalEditor,
  key: string,
  type: BlockType
): void {
  if (!editor.isEditable() || !supportsBlock(editor, type)) return;
  editor.update(
    () => {
      const reference = $getNodeByKey(key);
      if (!reference || !$isRootNode(reference.getParent())) return;

      const block = $createBlockOfType(type);
      reference.insertAfter(block);
      block.selectStart();
    },
    { tag: 'heroui-editor:insert-block' }
  );
}
