import type { PendingExportMode } from './export-projection.ts';
import { headingAnchors } from './heading-anchors.ts';
import {
  type ReaderNode,
  readReaderDocument,
  stringOf,
} from './reader-json.ts';
import { nodeText } from './reader-text-content.ts';

export interface DocumentOutlineEntry {
  /** The `id` on the rendered heading. Link to it with `#` + id. */
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
}

export function headingLevel(
  node: ReaderNode
): DocumentOutlineEntry['level'] | 0 {
  const match = /^h([1-6])$/.exec(stringOf(node.tag));
  return node.type === 'heading' && match
    ? (Number(match[1]) as DocumentOutlineEntry['level'])
    : 0;
}

/** One id per heading with text, in document order, at any depth. */
export function headingIds(
  nodes: ReaderNode[],
  prefix = ''
): Map<ReaderNode, string> {
  const headings: ReaderNode[] = [];
  const visit = (node: ReaderNode) => {
    if (headingLevel(node)) headings.push(node);
    else node.children?.forEach(visit);
  };
  nodes.forEach(visit);
  const anchors = headingAnchors(headings.map(nodeText), prefix);
  const ids = new Map<ReaderNode, string>();
  headings.forEach((node, index) => {
    const id = anchors[index];
    if (id) ids.set(node, id);
  });
  return ids;
}

/** Top-level headings, the same ones the editor's outline menu lists. */
export function documentOutline(
  document: unknown,
  options: { idPrefix?: string; pending?: PendingExportMode } = {}
): DocumentOutlineEntry[] {
  const { nodes } = readReaderDocument(document, options.pending);
  return outlineOf(nodes, headingIds(nodes, options.idPrefix));
}

export function outlineOf(
  nodes: ReaderNode[],
  ids: ReadonlyMap<ReaderNode, string>
): DocumentOutlineEntry[] {
  return nodes.flatMap((node) => {
    const id = ids.get(node);
    const level = headingLevel(node);
    return id && level ? [{ id, level, text: nodeText(node).trim() }] : [];
  });
}
