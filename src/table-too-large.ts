import {
  maxColumns,
  maxRows,
  type TableImportDocument,
} from './table-insert.ts';

/** Drops HTML tables that exceed the same bounds as the interactive table tool. */
export function removeOversizedTables(dom: TableImportDocument): void {
  for (const table of Array.from(dom.querySelectorAll('table'))) {
    const rows = Array.from(table.rows);
    const columns = rows.reduce(
      (widest, row) =>
        Math.max(
          widest,
          Array.from(row.cells).reduce(
            (total, cell) => total + Math.max(1, cell.colSpan || 1),
            0
          )
        ),
      0
    );
    if (rows.length > maxRows || columns > maxColumns) table.remove();
  }
}
