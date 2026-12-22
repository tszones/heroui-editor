import { type BlockNoteColors, themed } from './blocknote-inline.ts';
import { type TableCell, table } from './table.ts';
import { isRecord, type JsonNode, type MigrationContext } from './types.ts';

type ReadCell = (
  content: unknown,
  props: Record<string, unknown> & BlockNoteColors,
  at: string
) => JsonNode[];

/** `tableContent`: cells are text, or since 0.24 an object with its own look. */
export function readBlockNoteTable(
  content: Record<string, unknown>,
  at: string,
  context: MigrationContext,
  readCell: ReadCell
): JsonNode {
  const source = Array.isArray(content.rows) ? content.rows : [];
  const headerRows = Number(content.headerRows) || 0;
  const rows = source.map((row: unknown, y) => {
    const cells = isRecord(row) && Array.isArray(row.cells) ? row.cells : [];
    return cells.map((cell: unknown, x): TableCell => {
      const place = `${at}.rows[${y}].cells[${x}]`;
      const own = isRecord(cell) && cell.type === 'tableCell';
      const props = own && isRecord(cell.props) ? cell.props : {};
      return {
        colSpan: props.colspan,
        rowSpan: props.rowspan,
        header: y < headerRows ? 'row' : null,
        background: themed(props.backgroundColor, 'mark', place, context),
        blocks: readCell(own ? cell.content : cell, props, place),
      };
    });
  });
  const { columnWidths } = content;
  const headerColumns = Number(content.headerCols) || 0;
  return table(rows, at, context, {
    headerColumns,
    widths: Array.isArray(columnWidths) ? columnWidths : [],
  });
}
