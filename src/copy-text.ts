import { $generateJSONFromSelectedNodes } from '@lexical/clipboard';
import { $isTableSelection } from '@lexical/table';
import {
  $findMatchingParent,
  $isElementNode,
  $isRangeSelection,
  type BaseSelection,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { $selectedCellsText } from './copy-cells.ts';
import { exportJsonMarkdown } from './document-io.ts';

interface JsonNode {
  type: string;
  version: number;
  children?: JsonNode[];
  text?: string;
  format?: unknown;
  src?: string;
  altText?: string;
}

const inlineTypes = new Set(['text', 'linebreak', 'tab', 'link', 'autolink']);

const paragraph = (children: JsonNode[]): JsonNode => ({
  type: 'paragraph',
  version: 1,
  children,
  format: '',
});

const $blockOf = (node: LexicalNode) =>
  $findMatchingParent(
    node,
    (parent) => $isElementNode(parent) && !parent.isInline()
  );

/** Text without marks, links or structure reads best as it is. */
function isPlain(node: JsonNode): boolean {
  if (node.type === 'paragraph') return (node.children ?? []).every(isPlain);
  return !node.children && inlineTypes.has(node.type) && !node.format;
}

/** An embedded picture is megabytes of text. Its description is enough. */
function withoutImageData(node: JsonNode): JsonNode {
  if (node.type === 'image' && node.src?.startsWith('data:'))
    return paragraph([
      { type: 'text', version: 1, text: node.altText ?? '', format: 0 },
    ]);
  return node.children
    ? { ...node, children: node.children.map(withoutImageData) }
    : node;
}

/** Everything in a document with one table is its rows, without the table. */
const inTable = (nodes: JsonNode[]): JsonNode[] =>
  nodes.length > 0 && nodes.every(({ type }) => type === 'tablerow')
    ? [{ type: 'table', version: 1, children: nodes }]
    : nodes;

/**
 * Markdown for a selection over several blocks, or null when plain text says
 * the same. Part of one block stays plain: people copy a word or a command to
 * use it, not its marks. Selected cells are for a spreadsheet.
 */
export function $selectionText(
  editor: LexicalEditor,
  selection: BaseSelection | null
): string | null {
  if ($isTableSelection(selection)) return $selectedCellsText(selection);
  if (!$isRangeSelection(selection)) return null;
  const start = $blockOf(selection.anchor.getNode());
  const end = $blockOf(selection.focus.getNode());
  if (start && end?.is(start) && start.getParent()) return null;
  const { nodes } = $generateJSONFromSelectedNodes<JsonNode>(editor, selection);
  return nodesMarkdown(editor, nodes);
}

/** Null for text that reads best as it is. */
export function nodesMarkdown(
  editor: LexicalEditor,
  nodes: JsonNode[]
): string | null {
  if (nodes.every(isPlain)) return null;
  const root = {
    type: 'root',
    version: 1,
    children: inTable(nodes)
      .map(withoutImageData)
      .map((node) => (inlineTypes.has(node.type) ? paragraph([node]) : node)),
  };
  return exportJsonMarkdown(editor, JSON.stringify({ root }));
}
