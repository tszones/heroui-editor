import { slateText } from './slate-inline.ts';
import {
  isHeaderCell,
  isRow,
  isSlateText,
  type SlateElement,
  setting,
  slateSettings,
} from './slate-nodes.ts';
import { type TableCell, table } from './table.ts';
import type { JsonNode, MigrationContext } from './types.ts';

const known = [
  'colSpan',
  'rowSpan',
  'colspan',
  'rowspan',
  'background',
  'backgroundColor',
  'align',
  'textAlign',
];

function rowsOf(node: SlateElement, at: string) {
  const rows: { row: SlateElement; at: string }[] = [];
  node.children.forEach((child, index) => {
    const place = `${at}.children[${index}]`;
    if (isRow(child)) rows.push({ row: child, at: place });
    else if (!isSlateText(child)) rows.push(...rowsOf(child, place));
  });
  return rows;
}

export function readSlateTable(
  node: SlateElement,
  at: string,
  context: MigrationContext,
  readBlocks: (cell: SlateElement, at: string) => JsonNode[]
): JsonNode[] {
  const { report } = context;
  const layout = slateSettings(node, ['header', 'align', 'colSizes']);
  if (Object.keys(layout).length)
    report.add('table-layout removed', layout, at);
  const header = String(node.header ?? '');
  const rows = rowsOf(node, at).map(({ row, at: rowAt }, y) => {
    const cells = row.children.filter((cell) => !isSlateText(cell));
    const isHead =
      cells.every((cell) => isHeaderCell(cell as SlateElement)) ||
      row.header === true ||
      (y === 0 && /first_row/.test(header));
    const size = slateSettings(row, ['header']);
    if (Object.keys(size).length)
      report.add('table-layout removed', size, rowAt);
    return cells.map((child, index): TableCell => {
      const cell = child as SlateElement;
      const place = `${rowAt}.children[${index}]`;
      const rest = slateSettings(cell, known);
      if (Object.keys(rest).length)
        report.add('table-layout removed', rest, place);
      const isColumn = isHeaderCell(cell) || /first_column/.test(header);
      return {
        colSpan: setting(cell, 'colSpan', 'colspan'),
        rowSpan: setting(cell, 'rowSpan', 'rowspan'),
        background: setting(cell, 'background', 'backgroundColor'),
        header: isHead ? 'row' : isColumn && index === 0 ? 'column' : null,
        blocks: readBlocks(cell, place),
      };
    });
  });
  const title = node.children.find(
    (child) => !isSlateText(child) && /caption$/i.test(child.type ?? '')
  );
  const caption = title && slateText(title);
  const sizes = setting(node, 'colSizes');
  const widths = Array.isArray(sizes) ? sizes : [];
  return rows.length ? [table(rows, at, context, { widths, caption })] : [];
}
