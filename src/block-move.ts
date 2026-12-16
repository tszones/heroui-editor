import {
  $getNodeByKey,
  $isDecoratorNode,
  $isElementNode,
  $isRootNode,
  type DecoratorNode,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';

export type DropEdge = 'before' | 'after';

function $isMovable(
  node: LexicalNode | null | undefined
): node is ElementNode | DecoratorNode<unknown> {
  return (
    ($isElementNode(node) || $isDecoratorNode(node)) &&
    $isRootNode(node.getParent())
  );
}

function $focusBlock(node: ElementNode | DecoratorNode<unknown>) {
  if ($isElementNode(node)) node.selectStart();
  else node.selectNext();
}

/** Moves `sourceKey` before or after `targetKey`. No-op for identical keys. */
export function moveBlock(
  editor: LexicalEditor,
  sourceKey: string,
  targetKey: string,
  edge: DropEdge
): void {
  if (!editor.isEditable() || sourceKey === targetKey) return;

  editor.update(
    () => {
      const source = $getNodeByKey(sourceKey);
      const target = $getNodeByKey(targetKey);
      if (!$isMovable(source) || !$isMovable(target)) return;

      if (edge === 'before') target.insertBefore(source);
      else target.insertAfter(source);

      $focusBlock(source);
    },
    { tag: 'heroui-editor:move-block' }
  );
}

/** Moves a block one sibling up or down, used by the keyboard handle. */
export function moveBlockBy(
  editor: LexicalEditor,
  key: string,
  direction: 'up' | 'down'
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (!$isMovable(node)) return;

      const sibling =
        direction === 'up' ? node.getPreviousSibling() : node.getNextSibling();
      if (!$isMovable(sibling)) return;

      if (direction === 'up') sibling.insertBefore(node);
      else sibling.insertAfter(node);

      $focusBlock(node);
    },
    { tag: 'heroui-editor:move-block' }
  );
}
