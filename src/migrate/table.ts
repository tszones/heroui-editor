import { element, paragraph } from './nodes.ts';
import { readableOn, shading } from './style.ts';
import type { JsonNode, MigrationContext } from './types.ts';

export interface TableCell {
  colSpan?: unknown;
  rowSpan?: unknown;
  header?: 'row' | 'column' | 'both' | null;
  background?: unknown;
  blocks: JsonNode[];
}

const headerStates = { row: 1, column: 2, both: 3 } as const;
const span = (value: unknown) => Math.max(1, Math.trunc(Number(value)) || 1);

/** Builds a complete grid: short rows get empty cells, spans end at the edge. */
export function table(
  rows: TableCell[][],
  at: string,
  { report }: MigrationContext,
  columnCount = 0
): JsonNode {
  // A damaged file can claim a span of billions. Real tables stay below this.
  const reach = (value: unknown) => (span(value) > 100 ? 1 : span(value));
  const taken: number[] = [];
  const placed = rows.map((row, y) => {
    let x = 0;
    return row.map((cell) => {
      while ((taken[x] ?? 0) > y) x++;
      const left = x;
      const rowSpan = Math.min(span(cell.rowSpan), rows.length - y);
      for (; x < left + reach(cell.colSpan); x++) taken[x] = y + rowSpan;
      return { cell, left, rowSpan };
    });
  });
  const width = Math.max(1, columnCount, taken.length);
  const filled: number[] = Array.from({ length: width }, () => 0);
  const empty = (): JsonNode => cellNode({ blocks: [] }, 1, 1);
  const body = placed.map((row, y) => {
    const cells = row.map(({ cell, left, rowSpan }) => {
      const colSpan =
        span(cell.colSpan) > 100
          ? width - left
          : Math.min(span(cell.colSpan), width - left);
      if (colSpan !== span(cell.colSpan) || rowSpan !== span(cell.rowSpan))
        report.add(
          'table-layout changed',
          { colspan: cell.colSpan, rowspan: cell.rowSpan },
          at
        );
      for (let x = left; x < left + colSpan; x++) filled[x] = y + rowSpan;
      return cellNode(cell, colSpan, rowSpan);
    });
    for (let x = 0; x < width; x++) {
      if (filled[x] > y) continue;
      filled[x] = y + 1;
      cells.push(empty());
    }
    return element('tablerow', cells);
  });
  return element('table', body);
}

/** Text without its own color gets one that can be read on a shaded cell. */
function colorText(nodes: JsonNode[], color: string) {
  if (!color) return;
  for (const node of nodes) {
    const style = typeof node.style === 'string' ? node.style : '';
    if (node.type === 'text' && !/(?:^|; ?)color:/.test(style))
      node.style = ('color: ' + color + '; ' + style).trim();
    if (node.children) colorText(node.children, color);
  }
}

function cellNode(cell: TableCell, colSpan: number, rowSpan: number): JsonNode {
  const color = shading(cell.background);
  if (color) colorText(cell.blocks, readableOn(color));
  return {
    ...element('tablecell', cell.blocks.length ? cell.blocks : [paragraph([])]),
    backgroundColor: color,
    colSpan,
    headerState: cell.header ? headerStates[cell.header] : 0,
    rowSpan,
  };
}
