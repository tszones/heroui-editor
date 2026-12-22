import type { TableCellNode } from '@lexical/table';

import type { TableArea } from './table-area.ts';
import {
  type Axis,
  end,
  fillHoles,
  type Pair,
  type PlacedCell,
  type TableGrid,
} from './table-grid.ts';
import { headerBit, headerLines, insertLines } from './table-lines.ts';

type Region = Pick<TableArea, 'rows' | 'columns'>;

const rangeOf = ({ rows, columns }: Region, axis: Axis) =>
  axis === 0 ? rows : columns;

/** Whether a cell lies in a region: with all of it, a part of it, or not. */
function overlap(cell: PlacedCell, region: Region): 'all' | 'part' | 'none' {
  let isWhole = true;
  for (const axis of [0, 1] as const) {
    const { first, last } = rangeOf(region, axis);
    if (cell.start[axis] > last || end(cell, axis) <= first) return 'none';
    if (cell.start[axis] < first || end(cell, axis) > last + 1) isWhole = false;
  }
  return isWhole ? 'all' : 'part';
}

/** Adds what is missing at the end. New columns take the widths of the source. */
function growTo(grid: TableGrid, source: TableGrid, region: Region): void {
  for (const axis of [0, 1] as const) {
    const size = grid.size[axis];
    const missing = rangeOf(region, axis).last + 1 - size;
    if (missing <= 0) continue;
    insertLines(grid, axis, size, size - 1, missing);
    if (axis === 0 || !grid.widths || !source.widths) continue;
    const { first } = region.columns;
    for (let column = size; column < grid.size[1]; column++)
      grid.widths[column] = source.widths[(column - first) % source.size[1]];
  }
}

/** Header cells are where they were, whatever the pasted ones came from. */
function headerAt(rows: number, columns: number) {
  return ([row, column]: Pair) =>
    (row < rows ? headerBit(0) : 0) | (column < columns ? headerBit(1) : 0);
}

/** One cell goes into every selected one, and merged cells stay merged. */
function fillCells(cells: readonly PlacedCell[], copyOf: TableCellNode): void {
  for (const cell of cells) {
    cell.node = null;
    cell.copyOf = copyOf;
  }
}

/** How often a block fits when it fills a selection exactly, as in Excel. */
function repeats(source: TableGrid, { rows, columns }: Region): Pair {
  const down = (rows.last - rows.first + 1) / source.size[0];
  const across = (columns.last - columns.first + 1) / source.size[1];
  return Number.isInteger(down) && Number.isInteger(across)
    ? [down, across]
    : [1, 1];
}

/**
 * Overwrites cells from the start corner of an area on. The table grows when
 * the source is larger, and a merged cell that sticks out is split: what it
 * says stays in its first cell. Returns what was written.
 */
export function pasteGrid(
  grid: TableGrid,
  source: TableGrid,
  area: TableArea
): Region {
  const [only] = source.cells;
  if (source.cells.length === 1 && only.node) {
    fillCells(area.cells, only.node);
    return area;
  }
  const header = headerAt(headerLines(grid, 0), headerLines(grid, 1));
  const times = repeats(source, area);
  const [top, left] = [area.rows.first, area.columns.first];
  const region: Region = {
    rows: { first: top, last: top + source.size[0] * times[0] - 1 },
    columns: { first: left, last: left + source.size[1] * times[1] - 1 },
  };
  growTo(grid, source, region);
  for (const cell of grid.cells)
    if (overlap(cell, region) === 'part') cell.span = [1, 1];
  grid.cells = grid.cells.filter((cell) => overlap(cell, region) === 'none');
  for (let down = 0; down < times[0]; down++)
    for (let across = 0; across < times[1]; across++)
      for (const { node, start, span } of source.cells) {
        const at: Pair = [
          top + down * source.size[0] + start[0],
          left + across * source.size[1] + start[1],
        ];
        grid.cells.push({
          start: at,
          span: [...span],
          node: null,
          copyOf: node ?? undefined,
          header: header(at),
        });
      }
  fillHoles(grid, (at) => ({ header: header(at) }));
  return region;
}
