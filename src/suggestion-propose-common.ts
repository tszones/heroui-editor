import {
  $createTextNode,
  $isRootNode,
  type ElementNode,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { $wrapTextParts } from './selection-text.ts';
import {
  $createSuggestionMarkNode,
  $isSuggestionBlockNode,
  $isSuggestionMarkNode,
  type SuggestionMarkNode,
} from './suggestion-nodes.tsx';
import type { SuggestionChange, SuggestionScope } from './suggestion-types.ts';

export function wrapDelete(
  parts: TextNode[],
  id: string,
  change: SuggestionChange,
  scope: SuggestionScope
): SuggestionMarkNode[] {
  return $wrapTextParts(parts, () =>
    $createSuggestionMarkNode({ id, change, scope, role: 'delete' })
  );
}

export function insertMark(
  id: string,
  change: SuggestionChange,
  scope: SuggestionScope,
  text: string,
  source?: TextNode
): SuggestionMarkNode {
  const mark = $createSuggestionMarkNode({ id, change, scope, role: 'insert' });
  const node = $createTextNode(text);
  if (source) {
    node.setFormat(source.getFormat());
    node.setStyle(source.getStyle());
  }
  mark.append(node);
  return mark;
}

function ancestorSuggestionMark(node: LexicalNode): SuggestionMarkNode | null {
  let current: LexicalNode | null = node;
  while (current && !$isRootNode(current)) {
    if ($isSuggestionMarkNode(current)) return current;
    current = current.getParent();
  }
  return null;
}

function insertBoundary(
  node: TextNode,
  after: boolean,
  mark: SuggestionMarkNode
) {
  const anchor = ancestorSuggestionMark(node) ?? node;
  if (after) anchor.insertAfter(mark);
  else anchor.insertBefore(mark);
}

export function $insertAfterTextEnd(
  block: ElementNode,
  end: number,
  mark: SuggestionMarkNode
) {
  let offset = 0;
  const nodes = block.getAllTextNodes();
  for (const node of nodes) {
    const size = node.getTextContentSize();
    const nodeEnd = offset + size;
    if (end > nodeEnd) {
      offset = nodeEnd;
      continue;
    }
    if (end === offset) return insertBoundary(node, false, mark);
    if (end === nodeEnd) return insertBoundary(node, true, mark);
    const [before] = node.splitText(end - offset);
    insertBoundary(before, true, mark);
    return;
  }
  const last = nodes.at(-1);
  if (last) insertBoundary(last, true, mark);
}

export function wrapBlockDelete(
  block: ElementNode,
  id: string,
  change: SuggestionChange
): SuggestionMarkNode | null {
  const children = block.getChildren();
  if (children.length === 0) return null;
  const mark = $createSuggestionMarkNode({
    id,
    change,
    scope: 'block',
    role: 'delete',
  });
  block.append(mark);
  mark.append(...children);
  return mark;
}

export function insertBlockAfter(anchor: LexicalNode, node: LexicalNode) {
  let cursor = anchor;
  while (
    cursor.getNextSibling() &&
    $isSuggestionBlockNode(cursor.getNextSibling())
  ) {
    const next = cursor.getNextSibling();
    if (!next) break;
    cursor = next;
  }
  cursor.insertAfter(node);
}
