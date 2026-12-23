import {
  $createTableCellNode,
  $createTableRowNode,
  $isTableCellNode,
  $isTableRowNode,
  type TableCellHeaderState,
  type TableCellNode,
  type TableNode,
  type TableRowNode,
} from '@lexical/table';
import {
  $createParagraphNode,
  $deepCopy,
  $isElementNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import { $isFocusCell, $setFocusCell } from './table-focus.ts';

/** 0 counts rows, 1 counts columns. */
export type Axis = 0 | 1;
export type Pair = [rows: number, columns: number];

export interface PlacedCell {
  start: Pair;
  span: Pair;
  /** Null until the grid is written. */
  node: TableCellNode | null;
  /** Header bits: 1 in a header row, 2 in a header column. */
  header: number;
  /** A new cell repeats all of this one. */
  copyOf?: TableCellNode;
  /** A new empty cell takes the alignment of this one. */
  like?: TableCellNode;
}

/**
 * A table as cells on a grid. Every slot belongs to exactly one cell, so each
 * operation is a change of positions, and writing it back cannot tear a row.
 */
export interface TableGrid {
  size: Pair;
  cells: PlacedCell[];
  /** The nodes of the rows, null for new ones. */
  rows: (TableRowNode | null)[];
  widths: number[] | null;
  /** Columns the writer singled out. */
  focus: boolean[];
}

export const end = (cell: PlacedCell, axis: Axis) =>
  cell.start[axis] + cell.span[axis];

/** The cell on every slot. A slot nobody covers is undefined. */
export function slotsOf({
  size,
  cells,
}: Pick<TableGrid, 'size' | 'cells'>): (PlacedCell | undefined)[][] {
  const slots = Array.from({ length: size[0] }, () =>
    Array.from({ length: size[1] }, (): PlacedCell | undefined => undefined)
  );
  for (const cell of cells)
    for (let y = cell.start[0]; y < end(cell, 0); y++)
      for (let x = cell.start[1]; x < end(cell, 1); x++) slots[y][x] = cell;
  return slots;
}

/** Puts an empty cell on every slot that has none. */
export function fillHoles(
  grid: TableGrid,
  describe: (at: Pair) => Pick<PlacedCell, 'like' | 'header'> = () => ({
    header: 0,
  })
): void {
  // Cells never overlap, so they leave no hole when they add up to the table.
  const filled = grid.cells.reduce(
    (sum, { span }) => sum + span[0] * span[1],
    0
  );
  if (filled === grid.size[0] * grid.size[1]) return;
  const holes: PlacedCell[] = [];
  for (const [y, line] of slotsOf(grid).entries())
    for (const [x, cell] of line.entries())
      if (!cell)
        holes.push({
          start: [y, x],
          span: [1, 1],
          node: null,
          ...describe([y, x]),
        });
  grid.cells.push(...holes);
}

/** Places cells as a browser does, and keeps spans from overlapping. */
function $placeCells(rows: readonly TableRowNode[]): PlacedCell[] {
  const cells: PlacedCell[] = [];
  const taken = rows.map((): boolean[] => []);
  const isFree = (y: number, x: number, width: number) =>
    y < rows.length &&
    Array.from({ length: width }, (_, i) => taken[y][x + i]).every((t) => !t);
  for (const [y, row] of rows.entries()) {
    let x = 0;
    for (const node of row.getChildren().filter($isTableCellNode)) {
      while (taken[y][x]) x++;
      let width = 1;
      while (width < node.getColSpan() && isFree(y, x + width, 1)) width++;
      let height = 1;
      while (height < node.getRowSpan() && isFree(y + height, x, width))
        height++;
      for (let i = 0; i < height; i++)
        for (let j = 0; j < width; j++) taken[y + i][x + j] = true;
      cells.push({
        start: [y, x],
        span: [height, width],
        node,
        header: node.getHeaderStyles(),
      });
    }
  }
  return cells;
}

export function $readGrid(table: TableNode): TableGrid {
  const rows = table.getChildren().filter($isTableRowNode);
  const cells = $placeCells(rows);
  const columns = Math.max(0, ...cells.map((cell) => end(cell, 1)));
  const saved = table.getColWidths();
  const focus = Array.from({ length: columns }, () => false);
  for (const { node, start } of cells)
    if (start[0] === 0 && node && $isFocusCell(node)) focus[start[1]] = true;
  const grid: TableGrid = {
    size: [rows.length, columns],
    cells,
    rows,
    widths:
      saved?.length === columns && saved.every((width) => width > 0)
        ? [...saved]
        : null,
    focus,
  };
  fillHoles(grid);
  return grid;
}

/** The cell a node stands on. */
export const placeOf = (grid: TableGrid, node: LexicalNode) =>
  grid.cells.find((cell) => cell.node?.is(node));

/**
 * A row or column that only holds parts of merged cells has no size of its own.
 * Office and Word cannot read such a row, so it becomes part of the merge.
 */
function dropEmptyLines(grid: TableGrid, axis: Axis): void {
  const used = new Set(grid.cells.map((cell) => cell.start[axis]));
  for (let line = grid.size[axis] - 1; line >= 0; line--) {
    if (used.has(line)) continue;
    for (const cell of grid.cells) {
      if (cell.start[axis] > line) cell.start[axis]--;
      else if (end(cell, axis) > line) cell.span[axis]--;
    }
    grid.size[axis]--;
    if (axis === 0) grid.rows.splice(line, 1);
    else {
      const [width] = grid.widths?.splice(line, 1) ?? [];
      if (grid.widths && line > 0) grid.widths[line - 1] += width;
      grid.focus.splice(line, 1);
    }
  }
}

function $createCell({ copyOf, like }: PlacedCell): TableCellNode {
  if (copyOf) return $deepCopy(copyOf);
  const paragraph = $createParagraphNode();
  const example = like?.getFirstChild();
  if ($isElementNode(example)) paragraph.setFormat(example.getFormatType());
  const cell = $createTableCellNode().append(paragraph);
  return like ? cell.setVerticalAlign(like.getVerticalAlign()) : cell;
}

/** Replaces the part that differs, as every node in it is drawn again. */
function $setChildren(parent: ElementNode, next: LexicalNode[]): void {
  const now = parent.getChildren();
  const most = Math.min(now.length, next.length);
  let start = 0;
  while (start < most && now[start].is(next[start])) start++;
  let rest = 0;
  while (rest < most - start && now.at(-1 - rest)?.is(next.at(-1 - rest)))
    rest++;
  const added = next.slice(start, next.length - rest);
  const gone = now.length - start - rest;
  if (gone > 0 || added.length > 0) parent.splice(start, gone, added);
}

function $writeCell(placed: PlacedCell): TableCellNode {
  placed.node ??= $createCell(placed);
  const { node, span, header } = placed;
  if (node.getHeaderStyles() !== header)
    node.setHeaderStyles(header as TableCellHeaderState);
  if (node.getRowSpan() !== span[0]) node.setRowSpan(span[0]);
  if (node.getColSpan() !== span[1]) {
    node.setColSpan(span[1]);
    node.setWidth(undefined);
  }
  return node;
}

/** Writes the positions back and changes only the nodes that differ. */
export function $writeGrid(table: TableNode, grid: TableGrid): void {
  dropEmptyLines(grid, 0);
  dropEmptyLines(grid, 1);
  const rows = grid.rows.map((row) => row ?? $createTableRowNode());
  grid.rows = rows;
  const cells = rows.map((): PlacedCell[] => []);
  for (const cell of grid.cells) cells[cell.start[0]].push(cell);
  const lines = cells.map((line) =>
    line.sort((left, right) => left.start[1] - right.start[1]).map($writeCell)
  );
  $setChildren(table, rows);
  for (const [y, row] of rows.entries()) $setChildren(row, lines[y]);
  const { widths, focus } = grid;
  const saved = table.getColWidths();
  if (widths?.join() !== saved?.join()) table.setColWidths(widths ?? undefined);
  for (const { node, start } of grid.cells)
    if (node) $setFocusCell(node, start[0] === 0 && focus[start[1]] === true);
}

/** Fits spans, holes and widths together. A regular table stays untouched. */
export function $repairTable(table: TableNode): void {
  $writeGrid(table, $readGrid(table));
}
