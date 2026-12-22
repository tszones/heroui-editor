import { TableCellHeaderStates } from '@lexical/table';
import {
  type Axis,
  end,
  fillHoles,
  type Pair,
  slotsOf,
  type TableGrid,
} from './table-grid.ts';

/** Rows from `first` up to and including `last`, or columns. */
export interface LineRange {
  first: number;
  last: number;
}

const crossOf = (axis: Axis): Axis => (axis === 0 ? 1 : 0);
const pair = (axis: Axis, line: number, cross: number): Pair =>
  axis === 0 ? [line, cross] : [cross, line];
const repeat = <Value>(count: number, value: Value): Value[] =>
  Array.from({ length: count }, () => value);

/** The bit that makes a cell part of a header row, or of a header column. */
export const headerBit = (axis: Axis) =>
  axis === 0 ? TableCellHeaderStates.ROW : TableCellHeaderStates.COLUMN;

/** How many rows at the top, or columns at the start, are headers. */
export function headerLines(grid: TableGrid, axis: Axis): number {
  const slots = slotsOf(grid);
  const cross = Array.from({ length: grid.size[crossOf(axis)] }, (_, i) => i);
  let count = 0;
  while (
    count < grid.size[axis] &&
    cross.every((at) => {
      const [y, x] = pair(axis, count, at);
      return ((slots[y][x]?.header ?? 0) & headerBit(axis)) !== 0;
    })
  )
    count++;
  return count;
}

/** The header stays at the edge while rows or columns change places. */
function keepHeader(grid: TableGrid, axis: Axis, change: () => void): void {
  const count = headerLines(grid, axis);
  const bit = headerBit(axis);
  for (const cell of grid.cells)
    if (cell.start[axis] < count) cell.header &= ~bit;
  change();
  for (const cell of grid.cells)
    if (cell.start[axis] < count) cell.header |= bit;
}

/** Opens rows or columns. A merged cell across the gap grows. */
function openLines(grid: TableGrid, axis: Axis, at: number, count: number) {
  for (const cell of grid.cells) {
    if (cell.start[axis] >= at) cell.start[axis] += count;
    else if (end(cell, axis) > at) cell.span[axis] += count;
  }
  grid.size[axis] += count;
}

/** Fills new rows or columns with cells that line up with `line`. */
function fillLines(grid: TableGrid, axis: Axis, line: number, header: number) {
  const slots = slotsOf(grid);
  const kept = headerBit(crossOf(axis));
  fillHoles(grid, (at) => {
    const [y, x] = pair(axis, line, at[crossOf(axis)]);
    const like = slots[y]?.[x];
    return {
      like: like?.node ?? undefined,
      header: ((like?.header ?? 0) & kept) | header,
    };
  });
}

/** Adds empty rows or columns before the line `at`, modelled on `like`. */
export function insertLines(
  grid: TableGrid,
  axis: Axis,
  at: number,
  like: number,
  count = 1
): void {
  const header = at < headerLines(grid, axis) ? headerBit(axis) : 0;
  const width = grid.widths?.[like] ?? 0;
  openLines(grid, axis, at, count);
  if (axis === 0) grid.rows.splice(at, 0, ...repeat(count, null));
  else {
    grid.widths?.splice(at, 0, ...repeat(count, width));
    grid.focus.splice(at, 0, ...repeat(count, false));
  }
  fillLines(grid, axis, like < at ? like : like + count, header);
}

const isFree = (slots: ReturnType<typeof slotsOf>, [y, x]: Pair, span: Pair) =>
  slots
    .slice(y, y + span[0])
    .every((row) => row.slice(x, x + span[1]).every((slot) => !slot));

/** Repeats rows or columns right after themselves. */
export function duplicateLines(
  grid: TableGrid,
  axis: Axis,
  { first, last }: LineRange
): void {
  keepHeader(grid, axis, () => {
    const at = last + 1;
    const count = at - first;
    const originals = grid.cells.filter(
      (cell) => cell.start[axis] >= first && end(cell, axis) <= at
    );
    openLines(grid, axis, at, count);
    // A merged cell that grew into the gap leaves no room for copies there.
    const taken = slotsOf(grid);
    for (const { node, start, span, header } of originals) {
      const cross = crossOf(axis);
      const place = pair(axis, start[axis] + count, start[cross]);
      if (!isFree(taken, place, span)) continue;
      grid.cells.push({
        start: place,
        span: [...span],
        node: null,
        copyOf: node ?? undefined,
        header,
      });
    }
    if (axis === 0) grid.rows.splice(at, 0, ...repeat(count, null));
    else {
      grid.widths?.splice(at, 0, ...grid.widths.slice(first, at));
      grid.focus.splice(at, 0, ...repeat(count, false));
    }
    fillLines(grid, axis, last, 0);
  });
}

/** Takes rows or columns out. A merged cell keeps the part that remains. */
export function removeLines(
  grid: TableGrid,
  axis: Axis,
  { first, last }: LineRange
): void {
  const count = last - first + 1;
  grid.cells = grid.cells.filter((cell) => {
    const from = cell.start[axis];
    const cut = Math.min(end(cell, axis), last + 1) - Math.max(from, first);
    if (cut > 0) cell.span[axis] -= cut;
    if (from > last) cell.start[axis] -= count;
    else if (from > first) cell.start[axis] = first;
    return cell.span[axis] > 0;
  });
  grid.size[axis] -= count;
  if (axis === 0) grid.rows.splice(first, count);
  else {
    grid.widths?.splice(first, count);
    grid.focus.splice(first, count);
  }
}

/** The place every row or column gets, or null when a merged cell would tear. */
function placesFor(
  { cells }: TableGrid,
  axis: Axis,
  order: readonly number[]
): number[] | null {
  const places: number[] = [];
  for (const [place, line] of order.entries()) places[line] = place;
  const isWhole = cells.every((cell) => {
    const own = places.slice(cell.start[axis], end(cell, axis));
    return Math.max(...own) - Math.min(...own) + 1 === own.length;
  });
  return isWhole ? places : null;
}

/** Puts rows or columns in a new order. `order` lists the old positions. */
export function reorderLines(
  grid: TableGrid,
  axis: Axis,
  order: readonly number[]
): boolean {
  const places = placesFor(grid, axis, order);
  if (!places) return false;
  const arrange = <Value>(values: Value[]) => order.map((line) => values[line]);
  keepHeader(grid, axis, () => {
    for (const cell of grid.cells)
      cell.start[axis] = Math.min(
        ...places.slice(cell.start[axis], end(cell, axis))
      );
  });
  if (axis === 0) grid.rows = arrange(grid.rows);
  else {
    grid.widths = grid.widths && arrange(grid.widths);
    grid.focus = arrange(grid.focus);
  }
  return true;
}

/** The order after moving a range before the line `target`. */
export function movedOrder(
  size: number,
  { first, last }: LineRange,
  target: number
): number[] {
  const lines = Array.from({ length: size }, (_, line) => line);
  const moved = lines.splice(first, last - first + 1);
  lines.splice(target > last ? target - moved.length : target, 0, ...moved);
  return lines;
}

/** Where the first line of a range ends up when it moves before `target`. */
export const placeAfterMove = ({ first, last }: LineRange, target: number) =>
  target > last ? target - (last - first + 1) : target;

/** Every line a range can be dropped before without tearing a merged cell. */
export function moveTargets(
  grid: TableGrid,
  axis: Axis,
  range: LineRange
): number[] {
  const size = grid.size[axis];
  return Array.from({ length: size + 1 }, (_, target) => target).filter(
    (target) =>
      (target < range.first || target > range.last + 1) &&
      placesFor(grid, axis, movedOrder(size, range, target)) !== null
  );
}
