import { isBlockNode, type ReaderNode } from './reader-json.ts';
import {
  type DirectionKind,
  type DirectionTree,
  settleDirection,
  type TextDirection,
} from './text-direction.ts';

function kindOf(node: ReaderNode): DirectionKind {
  switch (node.type) {
    case 'table':
      return 'grid';
    case 'split':
      return node.layout === 'card' || node.layout === 'collapsible'
        ? 'text'
        : 'grid';
    case 'tablerow':
    case 'tablecell':
    case 'split-lane':
      return 'inside';
    case 'paragraph':
    case 'heading':
    case 'quote':
    case 'pull-quote':
    case 'list':
    case 'callout':
      return 'text';
    default:
      return 'none';
  }
}

function someText(node: ReaderNode, visit: (text: string) => boolean): boolean {
  if (typeof node.text === 'string') return visit(node.text);
  return node.children?.some((child) => someText(child, visit)) ?? false;
}

export const directionOf = ({
  direction,
}: ReaderNode): TextDirection | undefined =>
  direction === 'ltr' || direction === 'rtl' ? direction : undefined;

const tree: DirectionTree<ReaderNode> = {
  kind: kindOf,
  blocks: (node) =>
    node.type === 'list' ? [] : (node.children?.filter(isBlockNode) ?? []),
  someText,
  direction: (node) => directionOf(node) ?? null,
  setDirection: (node, direction) => {
    node.direction = direction ?? undefined;
  },
};

/**
 * Documents saved before the editor stored directions, or written by a server,
 * read the same way here as they do once the editor opens them. The nodes are
 * the reader's own copy.
 */
export function settleReaderDirection(
  nodes: ReaderNode[],
  base: TextDirection
): void {
  let before: TextDirection | null = null;
  for (const node of nodes)
    before = settleDirection(tree, node, base, before) ?? before;
}
