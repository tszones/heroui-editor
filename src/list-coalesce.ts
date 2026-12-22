import type { JsonNode } from './export-projection.ts';

function isSameList(left: JsonNode, right: JsonNode) {
  return (
    left.type === 'list' &&
    right.type === 'list' &&
    typeof left.listType === 'string' &&
    left.listType === right.listType
  );
}

function coalesceNode(node: JsonNode): JsonNode {
  if (!Array.isArray(node.children)) return node;
  return { ...node, children: coalesceListChildren(node.children) };
}

/**
 * Joins sibling lists of the same type. Accepting a suggestion runs the
 * editor's list transform, which does this merge; the export projection does
 * not, so Markdown would separate the pieces with a blank line.
 */
export function coalesceListChildren(children: JsonNode[]): JsonNode[] {
  const out: JsonNode[] = [];
  for (const child of children) {
    const next = coalesceNode(child);
    const prev = out.at(-1);
    if (prev && isSameList(prev, next)) {
      prev.children = [...(prev.children ?? []), ...(next.children ?? [])];
      continue;
    }
    out.push(next);
  }
  return out;
}
