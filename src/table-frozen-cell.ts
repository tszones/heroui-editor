const frozenTable = 'table[data-lexical-frozen-column]';

/** Whether a cell stays in view while the others scroll sideways. */
export const isFrozenCell = (cell: HTMLElement) =>
  cell.matches(`${frozenTable} tr:not([data-covered]) > :first-child`);

/** A cell of the column that stays in view, or null when none does. */
export const frozenCell = (table: HTMLTableElement) =>
  table.matches(frozenTable)
    ? table.querySelector<HTMLElement>('tr:not([data-covered]) > :first-child')
    : null;
