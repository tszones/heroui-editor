import type { DOMExportOutput } from 'lexical';

/** The column each cell starts at, with merged cells above and beside it. */
export function cellColumns(
  table: HTMLTableElement
): Map<HTMLTableCellElement, number> {
  const columns = new Map<HTMLTableCellElement, number>();
  // How many more rows each column is taken by a cell from above.
  const taken: number[] = [];
  for (const row of table.rows) {
    let column = 0;
    const next = taken.map((rows) => Math.max(rows - 1, 0));
    for (const cell of row.cells) {
      while (taken[column] > 0) column++;
      columns.set(cell, column);
      for (let i = 0; i < cell.colSpan; i++, column++)
        next[column] = cell.rowSpan - 1;
    }
    taken.splice(0, taken.length, ...Array.from(next, (rows) => rows ?? 0));
  }
  return columns;
}

/**
 * Word and Excel take the width of a cell, and not that of its column. Lexical
 * writes the same width for every cell.
 */
function writeCellWidths(table: HTMLTableElement): void {
  const widths = Array.from(
    table.querySelectorAll<HTMLElement>(':scope > colgroup > col'),
    (column) => Number.parseFloat(column.style.width)
  );
  if (widths.length === 0 || !widths.every((width) => width > 0)) return;
  for (const [cell, column] of cellColumns(table)) {
    const own = widths.slice(column, column + cell.colSpan);
    if (own.length === 0) continue;
    const width = own.reduce((sum, value) => sum + value, 0);
    cell.style.width = `${width}px`;
    // LibreOffice reads the attribute only, and takes it for one column.
    if (cell.colSpan === 1) cell.width = String(Math.round(width));
  }
}

export function withCellWidths(output: DOMExportOutput): DOMExportOutput {
  return {
    ...output,
    after: (exported) => {
      const table = output.after ? output.after(exported) : exported;
      if (table instanceof HTMLTableElement) writeCellWidths(table);
      return table;
    },
  };
}
