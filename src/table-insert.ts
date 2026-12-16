import {
  $createTableNodeWithDimensions,
  $getTableCellNodeFromLexicalNode,
  $isTableSelection,
} from '@lexical/table';
import {
  $getSelection,
  $isRangeSelection,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';

import {
  $insertDocumentBlock,
  $restoreBlockSelection,
} from './block-insert.ts';

/** The table cell that owns the current range or table selection. */
export function $selectedCell() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) && !$isTableSelection(selection))
    return null;
  return $getTableCellNodeFromLexicalNode(selection.anchor.getNode());
}

export const maxRows = 100;
export const maxColumns = 20;

/** Inserts a table at the caret, or after the block when the caret is gone. */
export function insertTable(
  editor: LexicalEditor,
  rows = 3,
  columns = 3,
  selection?: BaseSelection | null
): void {
  if (!editor.isEditable()) return;
  if (
    !Number.isInteger(rows) ||
    rows < 1 ||
    rows > maxRows ||
    !Number.isInteger(columns) ||
    columns < 1 ||
    columns > maxColumns
  ) {
    throw new RangeError('Invalid table dimensions');
  }
  editor.update(
    () => {
      $restoreBlockSelection(selection);
      if ($selectedCell()) return;
      const table = $createTableNodeWithDimensions(rows, columns, {
        rows: true,
        columns: false,
      });
      $insertDocumentBlock(table);
      table.selectStart();
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
