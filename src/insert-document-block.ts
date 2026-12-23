import {
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  type BaseSelection,
  type LexicalNode,
  type PointType,
  type RangeSelection,
} from 'lexical';
import { $insertBlock } from './block-split.ts';
import { $selectedCaption } from './image-query.ts';
import { $rowOf } from './image-row.ts';

/** The text can get shorter while a dialog is open, for example by an undo. */
function $keepInText(point: PointType): void {
  const node = point.getNode();
  const size = $isTextNode(node)
    ? node.getTextContentSize()
    : node.getChildrenSize();
  if (point.offset > size) point.set(point.key, size, point.type);
}

/** The text it was in can be gone by the time a dialog has loaded. */
const $isStillThere = (saved?: BaseSelection | null): saved is RangeSelection =>
  $isRangeSelection(saved) &&
  $getNodeByKey(saved.anchor.key)?.isAttached() === true &&
  $getNodeByKey(saved.focus.key)?.isAttached() === true;

export const $savedText = (saved: BaseSelection | null): string | undefined =>
  $isStillThere(saved) ? saved.getTextContent() : undefined;

/** Resolve the saved caret before testing which blocks can be inserted here. */
export function $restoreBlockSelection(saved?: BaseSelection | null) {
  // A host can replace the document while a file is uploading.
  if ($isStillThere(saved)) {
    const selection = saved.clone();
    $keepInText(selection.anchor);
    $keepInText(selection.focus);
    $setSelection(selection);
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
    $rowOf(inCaption.image).at(-1)?.insertAfter(node);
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
