import {
  $getTableNodeFromLexicalNodeOrThrow,
  $isTableCellNode,
} from '@lexical/table';
import {
  $getNodeByKey,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { $areaOf } from './table-area.ts';
import { $readGrid } from './table-grid.ts';
import { $selectedCell } from './table-insert.ts';
import {
  type TableAction,
  type TableEdit,
  tableOperations,
} from './table-operations.ts';

/** The cells an action works on: the selected ones, or the cell alone. */
export function $openEdit(cellKey: NodeKey, locale?: string): TableEdit | null {
  const cell = $getNodeByKey(cellKey);
  if (!$isTableCellNode(cell) || !cell.isAttached()) return null;
  const table = $getTableNodeFromLexicalNodeOrThrow(cell);
  const grid = $readGrid(table);
  return { table, grid, cell, area: $areaOf(grid, cell), locale };
}

/** The cell of the caret, or the first of the selected cells. */
export function getSelectedCell(editor: LexicalEditor): NodeKey | null {
  return editor
    .getEditorState()
    .read(() => $selectedCell()?.getKey() ?? null, { editor });
}

/** Whether an action would change the table. Must run inside `editor.read`. */
export function $canEditTable(cellKey: NodeKey, action: TableAction): boolean {
  const edit = $openEdit(cellKey);
  return edit !== null && tableOperations[action].can(edit);
}

/**
 * Changes the table around a cell, or around the selected cells when it is one
 * of them. A menu can take the focus, so the cell is looked up again here.
 * `locale` decides how a sort orders words and reads dates such as 3/4/2026.
 */
export function editTable(
  editor: LexicalEditor,
  cellKey: NodeKey,
  action: TableAction,
  { locale }: { locale?: string } = {}
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const edit = $openEdit(cellKey, locale);
      if (edit && tableOperations[action].can(edit))
        tableOperations[action].$run(edit);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
