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

export const $hasContent = (node: LexicalNode): boolean =>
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
