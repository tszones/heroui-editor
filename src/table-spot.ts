import {
  $getTableCellNodeFromLexicalNode,
  $getTableNodeFromLexicalNodeOrThrow,
  $isTableNode,
  $isTableSelection,
} from '@lexical/table';
import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { $areaOf } from './table-area.ts';
import {
  $measureTable,
  edgeNear,
  lineAt,
  placeIn,
  sameBoxes,
  type TableBoxes,
} from './table-boxes.ts';
import { tableElements } from './table-elements.ts';
import { placeOf, slotsOf, type TableGrid } from './table-grid.ts';
import { $lookAtGrid } from './table-grid-view.ts';
import type { LineRange } from './table-lines.ts';

/** Px on each side of a column edge that grab it. */
const EDGE_REACH = 5;

export interface TableSpot {
  table: NodeKey;
  boxes: TableBoxes;
  row: number;
  column: number;
  /** The column whose end is under the pointer. */
  edge: number | null;
  /** False when cells are selected, but the pointer and the focus are away. */
  isInUse: boolean;
  /** The selected cells. */
  area: { rows: LineRange; columns: LineRange } | null;
  dragging: 'resize' | 'move' | null;
}

export type TablePin = Pick<TableSpot, 'table' | 'row' | 'column' | 'edge'>;

/** Where the pointer rests, and on which table. */
export interface Pointed {
  table: NodeKey;
  clientX: number;
  clientY: number;
}

const sameRange = (a: LineRange, b: LineRange) =>
  a.first === b.first && a.last === b.last;

export function sameSpot(a: TableSpot | null, b: TableSpot | null): boolean {
  if (!a || !b) return a === b;
  const sameArea =
    a.area && b.area
      ? sameRange(a.area.rows, b.area.rows) &&
        sameRange(a.area.columns, b.area.columns)
      : a.area === b.area;
  return (
    a.table === b.table &&
    a.row === b.row &&
    a.column === b.column &&
    a.edge === b.edge &&
    a.isInUse === b.isInUse &&
    a.dragging === b.dragging &&
    sameArea &&
    sameBoxes(a.boxes, b.boxes)
  );
}

/** The table and cell of the caret, or of the cells that are selected. */
function $caretPlace() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) && !$isTableSelection(selection))
    return null;
  const cell = $getTableCellNodeFromLexicalNode(selection.focus.getNode());
  if (!cell) return null;
  const table = $getTableNodeFromLexicalNodeOrThrow(cell).getLatest();
  return { table, cell, isArea: $isTableSelection(selection) };
}

/** Whether two columns meet in a row, and not inside a merged cell. */
function hasEdge(grid: TableGrid, row: number, edge: number): boolean {
  const line = slotsOf(grid)[row];
  return edge === grid.size[1] || line?.[edge - 1] !== line?.[edge];
}

interface Finding {
  editor: LexicalEditor;
  container: HTMLElement;
  hasFocus: boolean;
  pin: TablePin | null;
  pointed: Pointed | null;
  before: TableSpot | null;
  dragging: TableSpot['dragging'];
}

function pointedAt(
  { container, before }: Finding,
  boxes: TableBoxes,
  grid: TableGrid,
  { clientX, clientY }: Pointed
) {
  const { x, y } = placeIn(container, boxes.isRtl)(clientX, clientY);
  const { rows, columns } = boxes;
  const isInside = y > rows[0] && y < (rows.at(-1) ?? 0);
  const row = lineAt(rows, y) ?? before?.row ?? 0;
  const near =
    isInside && !boxes.isCards ? edgeNear(columns, x, EDGE_REACH) : null;
  return {
    row,
    column: lineAt(columns, x) ?? before?.column ?? 0,
    edge: near !== null && hasEdge(grid, row, near) ? near - 1 : null,
  };
}

/** The row and column whose tools show, with the sizes they are drawn at. */
export function $findSpot(finding: Finding): TableSpot | null {
  const { editor, container, pin, pointed, dragging } = finding;
  const { hasFocus } = finding;
  const place = $caretPlace();
  // Selected cells keep their frame while a menu has the focus.
  const own = hasFocus || place?.isArea ? place : null;
  const key = pin?.table ?? pointed?.table;
  const node = key ? $getNodeByKey(key) : own?.table;
  if (!$isTableNode(node)) return null;
  const elements = tableElements(editor, node.getKey());
  if (!elements) return null;
  const grid = $lookAtGrid(node);
  const boxes = $measureTable(editor, container, elements, grid);
  if (!boxes) return null;
  const caret = own?.table.is(node) ? own : null;
  const cell = caret && placeOf(grid, caret.cell);
  const area = caret?.isArea ? $areaOf(grid, caret.cell) : null;
  const at =
    pin ??
    (pointed
      ? pointedAt(finding, boxes, grid, pointed)
      : cell && { row: cell.start[0], column: cell.start[1], edge: null });
  if (!at) return null;
  return {
    table: node.getKey(),
    boxes,
    row: Math.min(at.row, grid.size[0] - 1),
    column: Math.min(at.column, grid.size[1] - 1),
    edge: at.edge,
    isInUse: hasFocus || key !== undefined,
    area: area && { rows: area.rows, columns: area.columns },
    dragging,
  };
}
