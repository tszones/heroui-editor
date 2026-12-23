import type { LexicalEditor } from 'lexical';
import { hasCardRows, type TableElements } from './table-elements.ts';
import { frozenCell, isFrozenCell } from './table-frozen-cell.ts';
import { type Axis, end, type TableGrid } from './table-grid.ts';
import type { LineRange } from './table-lines.ts';

/**
 * Where the rows and columns of a table are, in px from the start corner of the
 * scrolled document. `x` runs from the start side, so right-to-left tables need
 * no second case.
 */
export interface TableBoxes {
  /** One more than there are rows. */
  rows: number[];
  /** One more than there are columns. */
  columns: number[];
  /** The part that is not scrolled out of the table's own box. */
  clip: { start: number; end: number };
  isRtl: boolean;
  /** The rows are cards, so there is no column to make wider. */
  isCards: boolean;
}

export interface Place {
  x: number;
  y: number;
}

/** From the window to the coordinates of `TableBoxes`. */
export function placeIn(
  container: HTMLElement,
  isRtl: boolean
): (clientX: number, clientY: number) => Place {
  const frame = container.getBoundingClientRect();
  const { scrollLeft, scrollTop, clientLeft, clientTop, clientWidth } =
    container;
  const left = frame.left + clientLeft;
  return (clientX, clientY) => ({
    x: isRtl
      ? left + clientWidth - clientX - scrollLeft
      : clientX - left + scrollLeft,
    y: clientY - frame.top - clientTop + scrollTop,
  });
}

type Sides = (element: HTMLElement) => [start: number, end: number];

/** Reads a column that stays in view as if nothing had been scrolled. */
function unscrolled(table: HTMLTableElement, sidesOf: Sides): Sides {
  if (!frozenCell(table)) return sidesOf;
  const [first] = sidesOf(table);
  return (element) => {
    const [start, stop] = sidesOf(element);
    return isFrozenCell(element)
      ? [first, first + stop - start]
      : [start, stop];
  };
}

/** Puts it where it stays, and ends what is scrolled under it at its edge. */
function behindFrozen(columns: number[], clipStart: number): number[] {
  const first = Math.max(columns[0], clipStart);
  const stop = first + columns[1] - columns[0];
  return columns.map((edge, index) =>
    index === 0 ? first : Math.max(edge, stop)
  );
}

/** Reads as few cells as the merged ones allow. */
function columnEdges(
  editor: LexicalEditor,
  { size, cells }: TableGrid,
  sidesOf: Sides
): number[] {
  const edges = Array.from({ length: size[1] + 1 }, () => Number.NaN);
  let missing = edges.length;
  for (const cell of cells) {
    if (missing === 0) break;
    const [from, to] = [cell.start[1], end(cell, 1)];
    if (!Number.isNaN(edges[from]) && !Number.isNaN(edges[to])) continue;
    const element = cell.node && editor.getElementByKey(cell.node.getKey());
    if (!element) continue;
    const [start, stop] = sidesOf(element);
    for (const [column, x] of [
      [from, start],
      [to, stop],
    ]) {
      if (!Number.isNaN(edges[column])) continue;
      edges[column] = x;
      missing--;
    }
  }
  return edges;
}

/** Rendered widths. Must run inside `editor.read`. */
export function $measureColumns(
  editor: LexicalEditor,
  { table }: TableElements,
  grid: TableGrid
): number[] {
  const isRtl = getComputedStyle(table).direction === 'rtl';
  const sidesOf = unscrolled(table, (element) => {
    const { left, right } = element.getBoundingClientRect();
    return isRtl ? [-right, -left] : [left, right];
  });
  const edges = columnEdges(editor, grid, sidesOf);
  return edges.slice(1).map((edge, column) => edge - edges[column]);
}

/** Must run inside `editor.read`, with the grid of the same state. */
export function $measureTable(
  editor: LexicalEditor,
  container: HTMLElement,
  { wrapper, table }: TableElements,
  grid: TableGrid
): TableBoxes | null {
  const isRtl = getComputedStyle(table).direction === 'rtl';
  const toPlace = placeIn(container, isRtl);
  const xOf = (element: HTMLElement): [number, number] => {
    const { left, right, top } = element.getBoundingClientRect();
    const sides = [toPlace(left, top).x, toPlace(right, top).x];
    return [Math.min(...sides), Math.max(...sides)];
  };
  const edges = columnEdges(editor, grid, unscrolled(table, xOf));
  const rows: number[] = [];
  for (const row of grid.rows) {
    const element = row && editor.getElementByKey(row.getKey());
    if (!element) return null;
    const { top, bottom, left } = element.getBoundingClientRect();
    rows.push(toPlace(left, top).y);
    if (rows.length === grid.rows.length) rows.push(toPlace(left, bottom).y);
  }
  if (edges.some(Number.isNaN) || edges.at(-1) === edges[0]) return null;
  const [start, stop] = xOf(wrapper);
  const columns = frozenCell(table)
    ? behindFrozen(edges, start + wrapper.clientLeft)
    : edges;
  const isCards = hasCardRows(table);
  return { rows, columns, clip: { start, end: stop }, isRtl, isCards };
}

/** The row or column at a coordinate, or null outside the table. */
export function lineAt(edges: readonly number[], at: number): number | null {
  if (at < edges[0] || at >= (edges.at(-1) ?? 0)) return null;
  return edges.findLastIndex((edge) => edge <= at);
}

/** The edge between two columns that is near enough to grab. */
export function edgeNear(
  edges: readonly number[],
  at: number,
  reach: number
): number | null {
  let best: number | null = null;
  for (let edge = 1; edge < edges.length; edge++) {
    const distance = Math.abs(edges[edge] - at);
    if (distance > reach) continue;
    if (best === null || distance < Math.abs(edges[best] - at)) best = edge;
  }
  return best;
}

export const extentOf = (
  edges: readonly number[],
  { first, last }: LineRange
) => ({ from: edges[first], to: edges[last + 1] });

export const edgesOf = (boxes: TableBoxes, axis: Axis) =>
  axis === 0 ? boxes.rows : boxes.columns;

export function sameBoxes(a: TableBoxes, b: TableBoxes): boolean {
  const same = (one: readonly number[], other: readonly number[]) =>
    one.length === other.length &&
    one.every((value, index) => Math.abs(value - other[index]) < 0.05);
  return (
    a.isRtl === b.isRtl &&
    a.isCards === b.isCards &&
    same([a.clip.start, a.clip.end], [b.clip.start, b.clip.end]) &&
    same(a.columns, b.columns) &&
    same(a.rows, b.rows)
  );
}
