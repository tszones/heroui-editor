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

import { $areaOf, onlyLines, type TableLines } from './table-area.ts';
import { $readGrid } from './table-grid.ts';
import { $selectedCell } from './table-insert.ts';
import {
  type TableAction,
  type TableEdit,
  tableOperations,
} from './table-operations.ts';

export interface EditOptions {
  /** Decides how a sort orders words and reads dates such as 3/4/2026. */
  locale?: string;
  /** What the menu of a handle stands for. */
  lines?: TableLines;
}

/** The cells an action works on: the selected ones, or the cell alone. */
export function $openEdit(
  cellKey: NodeKey,
  { locale, lines }: EditOptions = {}
): TableEdit | null {
  const cell = $getNodeByKey(cellKey);
  if (!$isTableCellNode(cell) || !cell.isAttached()) return null;
  const table = $getTableNodeFromLexicalNodeOrThrow(cell);
  const grid = $readGrid(table);
  const area = $areaOf(grid, cell);
  return {
    table,
    grid,
    cell,
    area: lines ? onlyLines(area, lines) : area,
    locale,
  };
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
  editLines(editor, cellKey, action, { locale });
}

/** The same, also for the menu of a handle, which stands for whole lines. */
export function editLines(
  editor: LexicalEditor,
  cellKey: NodeKey,
  action: TableAction,
  options: EditOptions
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const edit = $openEdit(cellKey, options);
      if (edit && tableOperations[action].can(edit))
        tableOperations[action].$run(edit);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
