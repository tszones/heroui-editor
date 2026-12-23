import { $getRoot, $isElementNode } from 'lexical';
import { $hasContent } from './empty-document.ts';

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
