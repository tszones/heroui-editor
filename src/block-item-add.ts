import {
  $createParagraphNode,
  $getEditor,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  type ElementNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { $enterNewBlock, $enterText } from './block-enter-new.ts';
import { $isBlank, $isItem } from './block-items.ts';
import { $dataOf, $isDefinedNode, definitionOf } from './block-node.ts';
import { $createDefinedBlock } from './block-node-class.tsx';

/** Still as it was added: no text, and no field that somebody changed. */
export function $isUnused(item: ElementNode): boolean {
  const start = definitionOf(item)?.data;
  return (
    $isBlank(item) &&
    $isDefinedNode(item) &&
    JSON.stringify($dataOf(item)) === JSON.stringify(start)
  );
}

/** How many more items the block around this one takes. */
function $room(item: ElementNode): number {
  const block = item.getParent();
  const max = definitionOf(block)?.max ?? Number.POSITIVE_INFINITY;
  return max - (block?.getChildrenSize() ?? 0);
}

export const $isFull = (item: ElementNode): boolean => $room(item) < 1;

/**
 * Puts a new item next to one and the caret in it. In a block that is full,
 * writing goes on in the next item, or below the block.
 */
export function $addItemAfter(item: ElementNode): void {
  const definition = definitionOf(item);
  if (!definition) return;
  if ($isFull(item)) {
    const after = item.getNextSibling();
    if ($isElementNode(after)) $enterText(after);
    else {
      const line = $createParagraphNode();
      item.getParentOrThrow().insertAfter(line);
      line.select();
    }
    return;
  }
  const next = $createDefinedBlock(definition);
  item.insertAfter(next);
  $enterNewBlock($getEditor(), next);
}

/** The item itself, the one with the caret in a block, or its last one. */
function $currentItem(node: LexicalNode | null): ElementNode | null {
  if ($isItem(node)) return node;
  if (!$isElementNode(node)) return null;
  const selection = $getSelection();
  const caret = $isRangeSelection(selection) ? selection.focus.getNode() : null;
  const current = node
    .getChildren()
    .find((item) => caret && (item.is(caret) || item.isParentOf(caret)));
  const item = current ?? node.getLastChild();
  return $isItem(item) ? item : null;
}

/** Adds an item after the one with the caret, or at the end of the block. */
export function addItem(editor: LexicalEditor, key: NodeKey): void {
  if (!editor.isEditable()) return;
  editor.getRootElement()?.focus({ preventScroll: true });
  editor.update(
    () => {
      const item = $currentItem($getNodeByKey(key));
      if (item && !$isFull(item)) $addItemAfter(item);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}

/** Adds several items with fields. They take the place of an unused one. */
export function addItems(
  editor: LexicalEditor,
  key: NodeKey,
  list: readonly object[]
): void {
  if (!editor.isEditable() || list.length === 0) return;
  editor.getRootElement()?.focus({ preventScroll: true });
  editor.update(
    () => {
      const item = $currentItem($getNodeByKey(key));
      const definition = definitionOf(item);
      if (!item || !definition) return;
      const isUnused = $isUnused(item);
      const room = $room(item) + (isUnused ? 1 : 0);
      if (room < 1) return;
      let last: LexicalNode = item;
      for (const data of list.slice(0, room)) {
        const next = $createDefinedBlock(definition, data);
        last.insertAfter(next);
        last = next;
      }
      if ($isElementNode(last)) last.selectStart();
      if (isUnused) item.remove();
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
