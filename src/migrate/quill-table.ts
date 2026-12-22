import { readQuillBlocks } from './quill-blocks.ts';
import type { Attributes, Line } from './quill-lines.ts';
import { type TableCell, table } from './table.ts';
import { isRecord, type JsonNode, type MigrationContext } from './types.ts';

interface CellPlace {
  row: string;
  /** Missing in Quill's own tables, where every line is a new cell. */
  cell?: string;
  colSpan?: unknown;
  rowSpan?: unknown;
  style?: unknown;
  background?: unknown;
  header?: boolean;
  /** Block format inside the cell, written back in Quill's own names. */
  line?: Attributes;
}

export function cellPlace(attributes: Attributes): CellPlace | null {
  const own = attributes.table;
  if (typeof own === 'string' && own.startsWith('row-')) return { row: own };
  const line = attributes['table-cell-line'];
  if (isRecord(line))
    return {
      row: String(line.row ?? attributes.row),
      cell: String(line.cell),
      colSpan: line.colspan ?? attributes.colspan,
      rowSpan: line.rowspan ?? attributes.rowspan,
      background: line['cell-bg'] ?? attributes['cell-bg'],
    };
  const title = attributes['table-header'];
  const container = attributes['table-list-container'];
  const head = attributes['table-th'];
  const box = isRecord(container)
    ? container
    : (head ?? attributes['table-cell']);
  if (!isRecord(box)) return null;
  const id =
    attributes['table-cell-block'] ??
    attributes['table-th-block'] ??
    (isRecord(title) ? title.cellId : box.cellId);
  return {
    row: String(box['data-row']),
    cell: String(id),
    colSpan: box.colspan,
    rowSpan: box.rowspan,
    style: box.style,
    header: head !== undefined || attributes['table-th-block'] !== undefined,
    line: {
      ...(isRecord(title) ? { header: title.value } : {}),
      ...(attributes['table-list'] ? { list: attributes['table-list'] } : {}),
    },
  };
}

/** Empty lines that hold column widths or the table's own style. */
export const startsTable = ({ attributes, parts }: Line) =>
  !parts.length &&
  ('table-col' in attributes || 'table-temporary' in attributes);

export function readTable(lines: Line[], context: MigrationContext): JsonNode {
  type Cell = CellPlace & { lines: Line[] };
  const rows: { id: string; cells: Cell[] }[] = [];
  const layout: unknown[] = [];
  const widths: unknown[] = [];
  for (const line of lines) {
    const { attributes } = line;
    if (startsTable(line)) {
      const column = attributes['table-col'];
      const { width, ...look } = isRecord(column) ? column : {};
      if ('table-col' in attributes) widths.push(width);
      if (Object.keys(look).length) layout.push(look);
      if ('table-temporary' in attributes)
        layout.push(attributes['table-temporary']);
      continue;
    }
    const place = cellPlace(attributes);
    if (!place) continue;
    if (rows.at(-1)?.id !== place.row) rows.push({ id: place.row, cells: [] });
    const row = rows[rows.length - 1].cells;
    let cell = row.at(-1);
    if (!cell || !place.cell || cell.cell !== place.cell) {
      cell = { ...place, lines: [] };
      row.push(cell);
    }
    cell.lines.push({
      ...line,
      attributes: { ...attributes, ...place.line },
    });
  }
  if (layout.length)
    context.report.add('table-layout removed', layout, lines[0].at);
  const cells = rows.map((row) =>
    row.cells.map(
      (cell): TableCell => ({
        colSpan: cell.colSpan,
        rowSpan: cell.rowSpan,
        header: cell.header ? 'row' : null,
        background:
          cell.background ??
          /(?:^|;)\s*background(?:-color)?:\s*([^;]+)/i
            .exec(String(cell.style ?? ''))?.[1]
            ?.trim(),
        blocks: readQuillBlocks(cell.lines, context, true),
      })
    )
  );
  return table(cells, lines[0].at, context, {
    columns: widths.length,
    widths,
  });
}
