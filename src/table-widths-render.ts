import type { TableNode } from '@lexical/table';

/** Lets the styles tell saved widths from columns that follow their text. */
export function $renderTableWidths(table: TableNode, element: HTMLElement) {
  const target =
    element instanceof HTMLTableElement
      ? element
      : element.querySelector('table');
  target?.toggleAttribute(
    'data-table-widths',
    table.getColWidths() !== undefined
  );
}
