import {
  $deleteTableColumnAtSelection,
  $deleteTableRowAtSelection,
  $getTableColumnIndexFromTableCellNode,
  $getTableNodeFromLexicalNodeOrThrow,
  $getTableRowIndexFromTableCellNode,
  $insertTableColumnAtSelection,
  $insertTableRowAtSelection,
  $isTableCellNode,
  $setTableRowIsHeader,
  TableCellHeaderStates,
  type TableCellNode,
} from '@lexical/table';
import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { $selectedCell, maxColumns, maxRows } from './table-insert.ts';

export const tableActions = {
  above: 'Insert row above',
  below: 'Insert row below',
  left: 'Insert column left',
  right: 'Insert column right',
  header: 'Toggle header row',
  deleteRow: 'Delete row',
  deleteColumn: 'Delete column',
  deleteTable: 'Delete table',
};

// Lexical selects the first row of a new column by default. Stay in the
// current row for a single caret, and keep its multi-cell behavior otherwise.
function $insertColumn(cell: TableCellNode, right: boolean) {
  const single = $isRangeSelection($getSelection());
  $insertTableColumnAtSelection(right);
  const adjacent = right ? cell.getNextSibling() : cell.getPreviousSibling();
  if (single && $isTableCellNode(adjacent)) adjacent.selectStart();
}

/** The menu can take focus. Resolve the original cell again before mutating. */
export function editTable(
  editor: LexicalEditor,
  cellKey: NodeKey,
  action: keyof typeof tableActions
) {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const cell = $getNodeByKey(cellKey);
      if (!$isTableCellNode(cell) || !cell.isAttached()) return;
      const table = $getTableNodeFromLexicalNodeOrThrow(cell);
      if (!$selectedCell()?.is(cell)) cell.selectStart();
      switch (action) {
        case 'above':
        case 'below': {
          if (table.getChildrenSize() >= maxRows) return;
          const column = $getTableColumnIndexFromTableCellNode(cell);
          const row = $insertTableRowAtSelection(action === 'below');
          const target = row?.getChildAtIndex(column);
          if ($isTableCellNode(target)) target.selectStart();
          else row?.selectStart();
          break;
        }
        case 'left':
        case 'right':
          if (table.getColumnCount() >= maxColumns) return;
          $insertColumn(cell, action === 'right');
          break;
        case 'header':
          $setTableRowIsHeader(
            table,
            $getTableRowIndexFromTableCellNode(cell),
            !cell.hasHeaderState(TableCellHeaderStates.ROW)
          );
          break;
        case 'deleteRow':
          $deleteTableRowAtSelection();
          break;
        case 'deleteColumn':
          if (table.getColumnCount() <= 1) break;
          $deleteTableColumnAtSelection();
          break;
        case 'deleteTable':
          table.selectNext();
          table.remove();
          break;
      }
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
