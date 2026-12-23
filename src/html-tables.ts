import { $createTableCellNode, TableCellHeaderStates } from '@lexical/table';
import { $getEditor, isHTMLElement } from 'lexical';

import { normalizeWidths } from './html-table-widths.ts';
import { headerStates } from './table-html.ts';

const { BOTH, COLUMN } = TableCellHeaderStates;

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

/** Lexical reads `scope="row"` as part of a header row, and "col" of a column. */
function writeHeaderScope(table: HTMLTableElement): void {
  for (const [cell, inferred] of headerStates(table)) {
    const state = Number(cell.dataset.cellHeader) || inferred;
    if (state === BOTH) cell.dataset.cellHeader = String(state);
    cell.setAttribute('scope', state === COLUMN ? 'col' : 'row');
  }
}

/** Keeps the words of a caption the way the export of this editor does. */
function readCaption(table: HTMLTableElement): void {
  const text = table.caption?.textContent?.replace(/\s+/g, ' ').trim();
  if (text) table.dataset.blockCaption ??= text;
  table.caption?.remove();
}

export function $normalizeTables(document: Document): void {
  const tables = document.querySelectorAll('table');
  const written = tables.length > 0 ? $defaultStyle() : null;
  for (const table of tables) {
    readCaption(table);
    writeHeaderScope(table);
    for (const row of table.rows)
      for (const cell of row.cells) if (written) removeDefaults(cell, written);
    normalizeWidths(table);
  }
}
