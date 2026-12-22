import {
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isParagraphNode,
  $isTextNode,
  type LexicalNode,
} from 'lexical';

/**
 * True when a seed may replace the document: the root is empty, or holds one
 * paragraph with no text. Images, tables, headings and extra blocks are content
 * even when they carry no text.
 */
export function $isEmptyDocument(): boolean {
  const children = $getRoot().getChildren();
  if (children.length === 0) return true;
  if (children.length > 1) return false;

  const [only] = children;
  if (!$isParagraphNode(only)) return false;
  return only
    .getChildren()
    .every((child) =>
      $isTextNode(child)
        ? child.getTextContent().trim() === ''
        : $isLineBreakNode(child)
    );
}

const $hasContent = (node: LexicalNode): boolean =>
  $isElementNode(node)
    ? node.getChildren().some($hasContent)
    : $isDecoratorNode(node) || node.getTextContent().trim() !== '';

/**
 * True when there is nothing to send: no words and no pictures, whatever the
 * empty lines are formatted as. An empty bullet is blank, but not empty.
 */
export function $isBlankDocument(): boolean {
  return !$hasContent($getRoot());
}

/** Drops blank lines and bullets around the text, but keeps one line. */
export function $trimDocument(): void {
  const root = $getRoot();
  for (const last of [true, false]) {
    let node = last ? root.getLastChild() : root.getFirstChild();
    while (node && root.getChildrenSize() > 1 && !$hasContent(node)) {
      node.remove();
      node = last ? root.getLastChild() : root.getFirstChild();
    }
  }
  // `- a`, Shift+Enter, Enter leaves an empty bullet at the end.
  const list = root.getLastChild();
  if (!$isElementNode(list) || list.getType() !== 'list') return;
  let item = list.getLastChild();
  while (item && list.getChildrenSize() > 1 && !$hasContent(item)) {
    item.remove();
    item = list.getLastChild();
  }
}
