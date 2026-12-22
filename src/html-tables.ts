import { $createTableCellNode, TableCellHeaderStates } from '@lexical/table';
import { $getEditor, isHTMLElement } from 'lexical';

import { normalizeWidths } from './html-table-widths.ts';

const defaults = ['width', 'text-align', 'background-color'];

/** What Lexical writes for a header cell without its own width or fill. */
export function $defaultStyle(): CSSStyleDeclaration | null {
  const cell = $createTableCellNode(TableCellHeaderStates.ROW);
  const { element } = cell.exportDOM($getEditor());
  return isHTMLElement(element) ? element.style : null;
}

/** Fixed values would keep header cells light in dark mode after an import. */
function removeDefaults(
  { style }: HTMLTableCellElement,
  written: CSSStyleDeclaration
): void {
  for (const name of defaults)
    if (style.getPropertyValue(name) === written.getPropertyValue(name))
      style.removeProperty(name);
}

/**
 * Lexical reads `scope="row"` as part of a header row and `scope="col"` as part
 * of a header column, and takes the first header cell for both.
 */
function writeHeaderScope(table: HTMLTableElement): void {
  const rows = Array.from(table.rows);
  const hasHeaderColumn = rows
    .slice(1)
    .some((row) => row.cells[0]?.tagName === 'TH');
  for (const [index, row] of rows.entries())
    for (const [column, cell] of Array.from(row.cells).entries()) {
      if (cell.tagName !== 'TH') continue;
      const inRow = index === 0;
      const inColumn = column === 0 && hasHeaderColumn;
      if (inRow && inColumn) cell.removeAttribute('scope');
      else cell.setAttribute('scope', inColumn ? 'col' : 'row');
    }
}

export function $normalizeTables(document: Document): void {
  const tables = document.querySelectorAll('table');
  const written = tables.length > 0 ? $defaultStyle() : null;
  for (const table of tables) {
    writeHeaderScope(table);
    for (const row of table.rows)
      for (const cell of row.cells) if (written) removeDefaults(cell, written);
    normalizeWidths(table);
  }
}
