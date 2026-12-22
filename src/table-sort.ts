import { $isTableSelection } from '@lexical/table';
import { $getSelection } from 'lexical';

import { $selectArea } from './table-area.ts';
import { $announce } from './table-events.ts';
import { $writeGrid, end, slotsOf, type TableGrid } from './table-grid.ts';
import { headerLines, type LineRange, reorderLines } from './table-lines.ts';
import type { TableEdit } from './table-operations.ts';
import { sortTexts } from './table-sort-values.ts';

/** Rows below the header. Those that share a merged cell stay together. */
function sortableRows(grid: TableGrid): LineRange[] {
  const groups: LineRange[] = [];
  const lastRow = Array.from({ length: grid.size[0] }, (_, row) => row);
  for (const cell of grid.cells)
    lastRow[cell.start[0]] = Math.max(lastRow[cell.start[0]], end(cell, 0) - 1);
  const header = headerLines(grid, 0);
  for (let first = 0; first < grid.size[0]; ) {
    let last = lastRow[first];
    for (let row = first; row <= last; row++)
      last = Math.max(last, lastRow[row]);
    // A header that reaches into the body takes those rows with it.
    if (first >= header) groups.push({ first, last });
    first = last + 1;
  }
  return groups;
}

/** The order of all rows once they are sorted by the text of one column. */
function sortedRows(
  grid: TableGrid,
  column: number,
  descending: boolean,
  locale?: string
): number[] {
  const groups = sortableRows(grid);
  const slots = slotsOf(grid);
  const texts = groups.map(
    ({ first }) => slots[first][column]?.node?.getTextContent() ?? ''
  );
  const fixed = groups[0]?.first ?? grid.size[0];
  return [
    ...Array.from({ length: fixed }, (_, row) => row),
    ...sortTexts(texts, descending, locale).flatMap((index) => {
      const { first, last } = groups[index];
      return Array.from({ length: last - first + 1 }, (_, row) => first + row);
    }),
  ];
}

/** Sorts all rows by one column. The header and merged rows stay whole. */
export const sortRows = (descending: boolean) => ({
  can: ({ grid, area: { columns } }: TableEdit) =>
    columns.first === columns.last && sortableRows(grid).length > 1,
  $run({ table, grid, area, locale }: TableEdit) {
    const column = area.columns.first;
    const order = sortedRows(grid, column, descending, locale);
    if (order.some((row, place) => row !== place)) {
      reorderLines(grid, 0, order);
      $writeGrid(table, grid);
      // Selected cells stay a rectangle, though their rows have moved apart.
      if ($isTableSelection($getSelection())) $selectArea(table, grid, area);
    }
    $announce({ type: 'sorted', column: column + 1, descending });
  },
});
