import type { TableNode } from '@lexical/table';

const frozenTable = 'table[data-lexical-frozen-column]';

/** Rows whose first cell is not in the first column, as one above covers it. */
export function coveredRows(firstSpans: readonly number[]): boolean[] {
  let end = 0;
  return firstSpans.map((span, row) => {
    if (row < end) return true;
    end = row + span;
    return false;
  });
}

/** Tells the style sheet which first cells are in the first column. */
export function $renderFrozenColumn(table: TableNode, element: HTMLElement) {
  const target =
    element instanceof HTMLTableElement
      ? element
      : element.querySelector('table');
  if (!target) return;
  const isFrozen = table.getFrozenColumns() > 0;
  if (!isFrozen && !target.querySelector(':scope > tr[data-covered]')) return;
  const rows = Array.from(target.rows);
  const covered = coveredRows(rows.map(({ cells }) => cells[0]?.rowSpan ?? 1));
  for (const [index, row] of rows.entries())
    row.toggleAttribute('data-covered', isFrozen && covered[index]);
}

/** Whether a cell stays in view while the others scroll sideways. */
export const isFrozenCell = (cell: HTMLElement) =>
  cell.matches(`${frozenTable} tr:not([data-covered]) > :first-child`);

/** A cell of the column that stays in view, or null when none does. */
export const frozenCell = (table: HTMLTableElement) =>
  table.matches(frozenTable)
    ? table.querySelector<HTMLElement>('tr:not([data-covered]) > :first-child')
    : null;
