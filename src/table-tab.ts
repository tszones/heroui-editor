import {
  $addUpdateTag,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_CRITICAL,
  HISTORY_PUSH_TAG,
  KEY_TAB_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { $selectSlot } from './table-area.ts';
import { $openEdit } from './table-edit.ts';
import { $selectedCell } from './table-insert.ts';
import { tableOperations } from './table-operations.ts';

/** Adds a row below the last cell and goes to its first cell. */
function $addRow(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const cell = $selectedCell();
  const edit = cell && $openEdit(cell.getKey());
  if (!edit) return false;
  const { grid, area } = edit;
  const [rows, columns] = grid.size;
  if (area.rows.last < rows - 1 || area.columns.last < columns - 1)
    return false;
  if (!tableOperations.below.can(edit)) return false;
  $addUpdateTag(HISTORY_PUSH_TAG);
  tableOperations.below.$run(edit);
  $selectSlot(grid, rows, 0);
  return true;
}

/**
 * Tab in the last cell adds a row, as in Word and spreadsheets. Lexical would
 * go on below the table, and what people type next would end up there.
 */
export function registerTableTab(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_TAB_COMMAND,
    (event) => {
      if (event.shiftKey || !editor.isEditable() || !$addRow()) return false;
      event.preventDefault();
      return true;
    },
    // Before the handler that Lexical registers for each table.
    COMMAND_PRIORITY_CRITICAL
  );
}
