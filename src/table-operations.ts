import {
  $isTableCellNode,
  $isTableSelection,
  $mergeCells,
  $unmergeCellNode,
  type TableCellNode,
  type TableNode,
} from '@lexical/table';
import { $createParagraphNode, $getSelection } from 'lexical';

import { $selectSlot, type TableArea } from './table-area.ts';
import { $clearCells, $isEmptyCell } from './table-cells.ts';
import { $announce } from './table-events.ts';
import {
  $repairTable,
  $writeGrid,
  type Axis,
  type TableGrid,
} from './table-grid.ts';
import { maxColumns, maxRows } from './table-insert.ts';
import {
  duplicateLines,
  headerBit,
  insertLines,
  type LineRange,
  movedOrder,
  moveTargets,
  placeAfterMove,
  removeLines,
  reorderLines,
} from './table-lines.ts';
import { sortRows } from './table-sort.ts';

export const tableActions = {
  above: 'Insert row above',
  below: 'Insert row below',
  left: 'Insert column left',
  right: 'Insert column right',
  header: 'Toggle header row',
  headerColumn: 'Toggle header column',
  freezeColumn: 'Toggle frozen first column',
  duplicateRow: 'Duplicate row',
  duplicateColumn: 'Duplicate column',
  moveRowUp: 'Move row up',
  moveRowDown: 'Move row down',
  moveColumnLeft: 'Move column left',
  moveColumnRight: 'Move column right',
  sortAscending: 'Sort ascending',
  sortDescending: 'Sort descending',
  merge: 'Merge cells',
  split: 'Split cell',
  clear: 'Clear contents',
  deleteRow: 'Delete row',
  deleteColumn: 'Delete column',
  deleteTable: 'Delete table',
};
export type TableAction = keyof typeof tableActions;

/** Most rows and columns an action may leave behind. */
export const tableLimits = [maxRows, maxColumns] as const;

export interface TableEdit {
  table: TableNode;
  grid: TableGrid;
  cell: TableCellNode;
  area: TableArea;
  /** Language for sorting. The browser's own when left out. */
  locale?: string;
}

const linesOf = ({ area }: TableEdit, axis: Axis): LineRange =>
  axis === 0 ? area.rows : area.columns;

function $removeTable({ table }: TableEdit) {
  // An empty line takes the place of a table that was alone, in a column too.
  if (table.getNextSibling() || table.getPreviousSibling()) table.selectNext();
  else {
    const line = $createParagraphNode();
    table.insertAfter(line);
    line.select();
  }
  table.remove();
}

const insert = (axis: Axis, after: boolean) => ({
  can: ({ grid }: TableEdit) => grid.size[axis] < tableLimits[axis],
  $run(edit: TableEdit) {
    const { table, grid, area } = edit;
    const { first, last } = linesOf(edit, axis);
    const line = after ? last + 1 : first;
    insertLines(grid, axis, line, after ? last : first);
    $writeGrid(table, grid);
    if (axis === 0) $selectSlot(grid, line, area.columns.first);
    else $selectSlot(grid, area.rows.first, line);
  },
});

const remove = (axis: Axis) => ({
  // Deleting the only column does nothing; deleting the only row is a delete.
  can: ({ grid }: TableEdit) => axis === 0 || grid.size[axis] > 1,
  $run(edit: TableEdit) {
    const { table, grid, area } = edit;
    const range = linesOf(edit, axis);
    if (range.last - range.first + 1 === grid.size[axis])
      return $removeTable(edit);
    removeLines(grid, axis, range);
    $writeGrid(table, grid);
    $selectSlot(grid, area.rows.first, area.columns.first);
  },
});

const duplicate = (axis: Axis) => ({
  can(edit: TableEdit) {
    const { first, last } = linesOf(edit, axis);
    return edit.grid.size[axis] + last - first + 1 <= tableLimits[axis];
  },
  $run(edit: TableEdit) {
    const { table, grid, area } = edit;
    const range = linesOf(edit, axis);
    duplicateLines(grid, axis, range);
    $writeGrid(table, grid);
    if (axis === 0) $selectSlot(grid, range.last + 1, area.columns.first);
    else $selectSlot(grid, area.rows.first, range.last + 1);
  },
});

/** The nearest place a row or column can move to. */
function nextTarget(edit: TableEdit, axis: Axis, forward: boolean) {
  const range = linesOf(edit, axis);
  const targets = moveTargets(edit.grid, axis, range);
  return forward
    ? targets.find((target) => target > range.last)
    : targets.findLast((target) => target < range.first);
}

const move = (axis: Axis, forward: boolean) => ({
  can: (edit: TableEdit) => nextTarget(edit, axis, forward) !== undefined,
  $run(edit: TableEdit) {
    const target = nextTarget(edit, axis, forward);
    if (target === undefined) return;
    const { table, grid } = edit;
    const range = linesOf(edit, axis);
    const count = grid.size[axis];
    if (!reorderLines(grid, axis, movedOrder(count, range, target))) return;
    $writeGrid(table, grid);
    const position = placeAfterMove(range, target) + 1;
    $announce({ type: 'moved', axis, position, count });
  },
});

const toggleHeader = (axis: Axis) => ({
  can: () => true,
  $run(edit: TableEdit) {
    const { table, grid } = edit;
    const { first, last } = linesOf(edit, axis);
    const bit = headerBit(axis);
    const cells = grid.cells.filter(
      ({ start, span }) =>
        start[axis] <= last && start[axis] + span[axis] > first
    );
    const isOn = cells.every(({ header }) => (header & bit) !== 0);
    for (const cell of cells)
      cell.header = isOn ? cell.header & ~bit : cell.header | bit;
    $writeGrid(table, grid);
  },
});

const isMerged = ({ span }: { span: readonly number[] }) =>
  span[0] * span[1] > 1;

const $nodesOf = ({ cells }: TableArea) =>
  cells.map(({ node }) => node?.getLatest()).filter($isTableCellNode);

/** What each action does, and when it would change anything. */
export const tableOperations: Record<
  TableAction,
  { can: (edit: TableEdit) => boolean; $run: (edit: TableEdit) => void }
> = {
  above: insert(0, false),
  below: insert(0, true),
  left: insert(1, false),
  right: insert(1, true),
  header: toggleHeader(0),
  headerColumn: toggleHeader(1),
  freezeColumn: {
    can: ({ grid }) => grid.size[1] > 1,
    $run: ({ table }) => {
      table.setFrozenColumns(table.getFrozenColumns() > 0 ? 0 : 1);
    },
  },
  duplicateRow: duplicate(0),
  duplicateColumn: duplicate(1),
  moveRowUp: move(0, false),
  moveRowDown: move(0, true),
  moveColumnLeft: move(1, false),
  moveColumnRight: move(1, true),
  sortAscending: sortRows(false),
  sortDescending: sortRows(true),
  merge: {
    can: ({ area }) => area.cells.length > 1,
    $run({ table, area }) {
      // Lexical trusts the saved spans, also past the last row.
      $repairTable(table);
      const cell = $mergeCells($nodesOf(area));
      $repairTable(table);
      cell?.selectEnd();
      const { rows, columns } = area;
      $announce({
        type: 'merged',
        rows: rows.last - rows.first + 1,
        columns: columns.last - columns.first + 1,
      });
    },
  },
  split: {
    can: ({ area }) => area.cells.some(isMerged),
    $run({ table, area, cell }) {
      $repairTable(table);
      for (const node of $nodesOf(area)) $unmergeCellNode(node);
      $repairTable(table);
      cell.selectStart();
      $announce({ type: 'split' });
    },
  },
  clear: {
    can: ({ area }) => !$nodesOf(area).every($isEmptyCell),
    $run({ area, cell }) {
      $clearCells($nodesOf(area));
      if (!$isTableSelection($getSelection())) cell.selectStart();
    },
  },
  deleteRow: remove(0),
  deleteColumn: remove(1),
  deleteTable: { can: () => true, $run: $removeTable },
};
