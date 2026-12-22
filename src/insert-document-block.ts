import {
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  type LexicalNode,
} from 'lexical';
import { $insertBlock } from './block-split.ts';
import { $selectedCaption } from './image-query.ts';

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
  // A caption holds one line of text, so the block goes below its image.
  const inCaption = $selectedCaption(selection);
  if (inCaption) {
    inCaption.image.insertAfter(node);
    return;
  }
  if ($isRangeSelection(selection) && selection.isCollapsed()) {
    const paragraph = selection.anchor.getNode();
    if ($isParagraphNode(paragraph) && paragraph.isEmpty()) {
      paragraph.insertBefore(node);
      paragraph.select();
      return;
    }
  }
  $insertBlock(node);
}
