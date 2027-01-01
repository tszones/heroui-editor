import { type LexicalEditor, type LexicalNode, setDOMUnmanaged } from 'lexical';
import { $tableFigures, type TableColumn } from './table-columns.ts';

const flag = (element: HTMLElement, name: string, value: string | null) => {
  if (value === null) element.removeAttribute(name);
  else if (element.getAttribute(name) !== value)
    element.setAttribute(name, value);
};

/**
 * The sum row uses plain elements: Lexical counts every `td` as a cell. It also
 * counts what follows the last row as rows, and the caret could not leave the
 * table, so this sits in front of them. A footer group is drawn at the end.
 */
function totalsRow(columns: TableColumn[], label: string): HTMLElement {
  const group = document.createElement('div');
  group.setAttribute('role', 'rowgroup');
  group.setAttribute('data-table-totals', '');
  group.contentEditable = 'false';
  setDOMUnmanaged(group);
  const row = document.createElement('div');
  row.setAttribute('role', 'row');
  const labelled = columns.findIndex(({ total }) => total === null);
  for (const [index, column] of columns.entries()) {
    const cell = document.createElement('div');
    cell.setAttribute('role', index === labelled ? 'rowheader' : 'cell');
    cell.setAttribute('data-table-total', '');
    if (column.total !== null) cell.setAttribute('data-numeric', '');
    if (column.isFocus) cell.setAttribute('data-focus', '');
    if (column.label) cell.setAttribute('data-label', column.label);
    cell.textContent = column.total ?? (index === labelled ? label : '');
    row.appendChild(cell);
  }
  group.appendChild(row);
  return group;
}

export function totalsOf(table: Element): HTMLElement | null {
  return table.querySelector<HTMLElement>(':scope > [data-table-totals]');
}

/** Marks number cells, labels cells with their column and keeps the sums. */
export function $renderTableFigures(
  editor: LexicalEditor,
  table: LexicalNode,
  element: HTMLElement,
  { marks, totals, label }: { marks: boolean; totals: boolean; label: string }
): void {
  const target =
    element instanceof HTMLTableElement
      ? element
      : element.querySelector('table');
  if (!target) return;
  const current = totalsOf(target);
  if (!marks && !totals && !current && !target.hasAttribute('data-marked'))
    return;
  const { columns, cells } = $tableFigures(table);
  flag(target, 'data-marked', marks ? '' : null);
  for (const [key, x] of cells) {
    const cell = editor.getElementByKey(key);
    if (!cell) continue;
    const column = columns[x];
    flag(cell, 'data-numeric', marks && column.isNumber ? '' : null);
    flag(cell, 'data-focus', marks && column.isFocus ? '' : null);
    flag(cell, 'data-label', marks && column.label ? column.label : null);
  }
  const next = totals ? totalsRow(columns, label) : null;
  if (current && next?.isEqualNode(current)) return;
  current?.remove();
  if (next) target.insertBefore(next, target.querySelector(':scope > tr'));
}
