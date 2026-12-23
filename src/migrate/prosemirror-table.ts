import {
  attributesOf,
  type ProseMirrorNode,
  plainText,
  reportAttributes,
  typeName,
} from './prosemirror-inline.ts';
import { type TableCell, table } from './table.ts';
import type { JsonNode, MigrationContext } from './types.ts';

const known = [
  'colspan',
  'rowspan',
  'colwidth',
  'background',
  'backgroundColor',
  // Applied to the text of the cell.
  'align',
  'textAlign',
];

const isHeader = (node: ProseMirrorNode) =>
  /^(?:tableHeader|tableHeaderCell|tableHead)$/.test(typeName(node));

/** Rows of a `table` node. Header, body and footer groups are flattened. */
function rowsOf(node: ProseMirrorNode, at: string) {
  const rows: { row: ProseMirrorNode; at: string }[] = [];
  node.content?.forEach((child, index) => {
    const place = `${at}.content[${index}]`;
    if (typeName(child) === 'tableRow') rows.push({ row: child, at: place });
    else rows.push(...rowsOf(child, place));
  });
  return rows;
}

export function readTable(
  node: ProseMirrorNode,
  at: string,
  context: MigrationContext,
  readBlocks: (cell: ProseMirrorNode, at: string) => JsonNode[]
): JsonNode {
  reportAttributes(node, [], 'block-format removed', at, context);
  const rows = rowsOf(node, at).map(({ row, at: rowAt }) => {
    const cells = row.content ?? [];
    const headerRow = cells.every(isHeader);
    return cells.map((cell, index): TableCell => {
      const attrs = attributesOf(cell);
      const cellAt = `${rowAt}.content[${index}]`;
      reportAttributes(cell, known, 'block-format removed', cellAt, context);
      return {
        colSpan: attrs.colspan,
        rowSpan: attrs.rowspan,
        widths: Array.isArray(attrs.colwidth) ? attrs.colwidth : undefined,
        background: attrs.backgroundColor ?? attrs.background,
        header: isHeader(cell) ? (headerRow ? 'row' : 'column') : null,
        blocks: readBlocks(cell, cellAt),
      };
    });
  });
  const caption = node.content?.find(({ type }) => /caption$/i.test(type));
  return table(rows, at, context, { caption: caption && plainText(caption) });
}
