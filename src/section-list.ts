import type { ElementNode, LexicalNode } from 'lexical';
import { headingAnchors } from './heading-anchors.ts';

/** A heading of the document in the editor. */
export interface DocumentSection {
  key: string;
  /** The same as `DocumentReader` writes. Undefined without text. */
  id: string | undefined;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  /** What the page shows. */
  text: string;
  /** Inside a column, a callout or another block. The outline leaves it out. */
  isNested: boolean;
}

// By name, so that this file does not load Lexical.
const holdsNodes = (node: LexicalNode): node is ElementNode =>
  'getChildren' in node;

/** What the page shows: a suggested deletion is gone there already. */
export function $textOnPage(node: LexicalNode | null): string {
  if (!node) return '';
  if (
    node.getType() === 'heroui-suggestion-mark' &&
    'getRole' in node &&
    typeof node.getRole === 'function' &&
    node.getRole() === 'delete'
  )
    return '';
  return holdsNodes(node)
    ? node.getChildren().map($textOnPage).join('')
    : node.getTextContent();
}

/** Every heading at any depth, in document order, with the id of its page. */
export function $sectionsOf(root: ElementNode, prefix = ''): DocumentSection[] {
  const found: Omit<DocumentSection, 'id'>[] = [];
  const visit = (node: LexicalNode) => {
    if (node.getType() === 'heading' && 'getTag' in node) {
      const { getTag } = node as LexicalNode & { getTag(): string };
      found.push({
        key: node.getKey(),
        level: Number(getTag.call(node)[1]) as DocumentSection['level'],
        // An input method starts with a space of no width.
        text: $textOnPage(node).replaceAll('\u200b', '').trim(),
        isNested: node.getParent() !== root,
      });
    } else if (holdsNodes(node)) node.getChildren().forEach(visit);
  };
  visit(root);
  const ids = headingAnchors(
    found.map(({ text }) => text),
    prefix
  );
  return found.map((section, index) => ({ ...section, id: ids[index] }));
}
