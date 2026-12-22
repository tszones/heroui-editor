import {
  $isTableNode,
  $isTableSelection,
  type TableNode,
} from '@lexical/table';
import {
  $getNodeByKey,
  $getSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { $selectLines, $selectSlot } from './table-area.ts';
import { TABLE_EVENT_COMMAND } from './table-events.ts';
import {
  $readGrid,
  $writeGrid,
  type Axis,
  type TableGrid,
} from './table-grid.ts';
import {
  insertLines,
  type LineRange,
  movedOrder,
  placeAfterMove,
  reorderLines,
} from './table-lines.ts';
import { tableLimits } from './table-operations.ts';

function changeTable(
  editor: LexicalEditor,
  key: NodeKey,
  $change: (table: TableNode, grid: TableGrid) => void
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const table = $getNodeByKey(key);
      if ($isTableNode(table)) $change(table, $readGrid(table));
    },
    { discrete: true, tag: HISTORY_PUSH_TAG }
  );
}

/** Adds an empty row or column before a line, and puts the caret in it. */
export function insertLineAt(
  editor: LexicalEditor,
  key: NodeKey,
  axis: Axis,
  { at, cross }: { at: number; cross: number }
): void {
  changeTable(editor, key, (table, grid) => {
    if (grid.size[axis] >= tableLimits[axis]) return;
    insertLines(grid, axis, at, Math.max(0, at - 1));
    $writeGrid(table, grid);
    $selectSlot(grid, axis === 0 ? at : cross, axis === 0 ? cross : at);
  });
}

/** Moves rows or columns before another line, and keeps them selected. */
export function moveLines(
  editor: LexicalEditor,
  key: NodeKey,
  axis: Axis,
  range: LineRange,
  target: number
): void {
  changeTable(editor, key, (table, grid) => {
    const count = grid.size[axis];
    if (!reorderLines(grid, axis, movedOrder(count, range, target))) return;
    $writeGrid(table, grid);
    const first = placeAfterMove(range, target);
    const last = first + range.last - range.first;
    $selectLines(table, grid, axis, { first, last });
    editor.dispatchCommand(TABLE_EVENT_COMMAND, {
      type: 'moved',
      axis,
      position: first + 1,
      count,
    });
  });
}

/** Selects whole rows or columns, and returns one of the cells. */
export function selectLines(
  editor: LexicalEditor,
  key: NodeKey,
  axis: Axis,
  range: LineRange
): NodeKey | null {
  let cell: NodeKey | null = null;
  editor.update(
    () => {
      const table = $getNodeByKey(key);
      if (!$isTableNode(table)) return;
      $selectLines(table, $readGrid(table), axis, range);
      const selection = $getSelection();
      if ($isTableSelection(selection)) cell = selection.anchor.key;
    },
    { discrete: true }
  );
  return cell;
}
