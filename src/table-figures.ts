import {
  $computeTableMapSkipCellCheck,
  $isTableNode,
  TableCellHeaderStates,
  type TableCellNode,
} from '@lexical/table';
import {
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  setDOMUnmanaged,
} from 'lexical';
import { $isFocusCell } from './table-focus.ts';
import { isNumberColumn, sumCells } from './table-numbers.ts';

export interface TableColumn {
  label: string;
  isNumber: boolean;
  /** The column the writer singled out. */
  isFocus: boolean;
  total: string | null;
}

interface TableFigures {
  columns: TableColumn[];
  /** First column of every cell. */
  cells: Map<NodeKey, number>;
}

/** Header labels, number columns and sums, with merged cells counted once. */
export function $tableFigures(table: LexicalNode): TableFigures {
  const cells = new Map<NodeKey, number>();
  if (!$isTableNode(table)) return { columns: [], cells };
  const [map] = $computeTableMapSkipCellCheck(table, null, null);
  const headers: string[] = [];
  const focused = new Set<number>();
  const bodies: string[][] = [];
  const isHeaderRow = (row: (typeof map)[number]) =>
    row.every(({ cell }) => cell.hasHeaderState(TableCellHeaderStates.ROW));
  for (const [y, row] of map.entries()) {
    const header = y === 0 && isHeaderRow(row);
    for (const [x, entry] of row.entries()) {
      bodies[x] ??= [];
      if (!entry || entry.startRow !== y || entry.startColumn !== x) continue;
      const cell: TableCellNode = entry.cell;
      cells.set(cell.getKey(), x);
      if (y === 0 && $isFocusCell(cell)) focused.add(x);
      const text = cell.getTextContent().trim();
      if (header) headers[x] = text;
      else bodies[x].push(text);
    }
  }
  return {
    cells,
    columns: bodies.map((texts, x) => {
      const isNumber = isNumberColumn(texts);
      return {
        label: headers[x] ?? '',
        isNumber,
        // The last column until the writer picks one.
        isFocus: focused.size ? focused.has(x) : x === bodies.length - 1,
        total: isNumber ? sumCells(texts) : null,
      };
    }),
  };
}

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
