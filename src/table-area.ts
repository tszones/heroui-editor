import {
  $createTableSelectionFrom,
  $isTableCellNode,
  $isTableSelection,
  type TableCellNode,
  type TableNode,
} from '@lexical/table';
import { $getSelection, $setSelection } from 'lexical';
import {
  end,
  type PlacedCell,
  placeOf,
  slotsOf,
  type TableGrid,
} from './table-grid.ts';
import type { LineRange } from './table-lines.ts';

/** A rectangle of cells, with every merged cell whole. */
export interface TableArea {
  rows: LineRange;
  columns: LineRange;
  cells: PlacedCell[];
}

/** The rows or columns a handle stands for. */
export interface TableLines {
  axis: 0 | 1;
  range: LineRange;
}

/** Only those lines of an area, which merged cells can make larger. */
export function onlyLines(
  area: TableArea,
  { axis, range }: TableLines
): TableArea {
  const cells = area.cells.filter(
    ({ start }) => start[axis] >= range.first && start[axis] <= range.last
  );
  return {
    ...area,
    [axis === 0 ? 'rows' : 'columns']: range,
    cells: cells.length > 0 ? cells : area.cells,
  };
}

/** The smallest rectangle around cells that cuts no merged cell. */
export function areaAround(
  grid: TableGrid,
  inside: readonly PlacedCell[]
): TableArea {
  let cells = [...inside];
  for (;;) {
    const top = Math.min(...cells.map((cell) => cell.start[0]));
    const left = Math.min(...cells.map((cell) => cell.start[1]));
    const bottom = Math.max(...cells.map((cell) => end(cell, 0)));
    const right = Math.max(...cells.map((cell) => end(cell, 1)));
    const touched = grid.cells.filter(
      (cell) =>
        cell.start[0] < bottom &&
        end(cell, 0) > top &&
        cell.start[1] < right &&
        end(cell, 1) > left
    );
    if (touched.length === cells.length)
      return {
        rows: { first: top, last: bottom - 1 },
        columns: { first: left, last: right - 1 },
        cells,
      };
    cells = touched;
  }
}

/** The selected cells when `cell` is one of them, or `cell` alone. */
export function $areaOf(grid: TableGrid, cell: TableCellNode): TableArea {
  const own = placeOf(grid, cell);
  if (!own) throw new Error('The cell is not part of the table');
  const selection = $getSelection();
  if ($isTableSelection(selection)) {
    const [anchor, focus] = [selection.anchor, selection.focus].map((point) =>
      placeOf(grid, point.getNode())
    );
    if (anchor && focus) {
      const area = areaAround(grid, [anchor, focus]);
      if (area.cells.includes(own)) return area;
    }
  }
  return areaAround(grid, [own]);
}

/** Puts the caret in the cell that covers a position. */
export function $selectSlot(grid: TableGrid, row: number, column: number) {
  const [rows, columns] = grid.size;
  const slot = slotsOf(grid)[Math.min(row, rows - 1)];
  slot?.[Math.min(column, columns - 1)]?.node?.selectStart();
}

/** Selects a rectangle of cells between two corners. */
export function $selectCells(
  table: TableNode,
  from: TableCellNode,
  to: TableCellNode
): void {
  if ($isTableCellNode(from) && $isTableCellNode(to))
    $setSelection($createTableSelectionFrom(table, from, to));
}

/** Selects the cells that are in a rectangle now. */
export function $selectArea(
  table: TableNode,
  grid: TableGrid,
  { rows, columns }: Pick<TableArea, 'rows' | 'columns'>
): void {
  const slots = slotsOf(grid);
  const from = slots[rows.first]?.[columns.first]?.node;
  const to = slots[rows.last]?.[columns.last]?.node;
  if (from && to) $selectCells(table, from, to);
}

/**
 * Selects whole rows or columns. A merged cell that also covers other lines
 * stays out as long as something else is left to select.
 */
export function $selectLines(
  table: TableNode,
  grid: TableGrid,
  axis: 0 | 1,
  { first, last }: LineRange
): void {
  const touched = grid.cells.filter(
    (cell) => cell.start[axis] <= last && end(cell, axis) > first
  );
  const inside = touched.filter(
    (cell) => cell.start[axis] >= first && end(cell, axis) <= last + 1
  );
  const cells = inside.length ? inside : touched;
  const cross = axis === 0 ? 1 : 0;
  const order = [...cells].sort(
    (left, right) =>
      left.start[cross] - right.start[cross] ||
      left.start[axis] - right.start[axis]
  );
  const from = order[0]?.node;
  const to = order.at(-1)?.node;
  if (from && to) $selectCells(table, from, to);
}
