import { $createTableNodeWithDimensions } from '@lexical/table';
import {
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { type SelectionOptions, warnOld } from './deprecation.ts';
import { $insertDocumentBlock } from './insert-document-block.ts';
import { $restoreBlockSelection } from './restore-selection.ts';
import { $selectedCell, maxColumns, maxRows } from './table-insert.ts';

export interface InsertTableOptions extends SelectionOptions {
  /** Rows, with the header row counted in. @default 3 */
  rows?: number;
  /** @default 3 */
  columns?: number;
}

/** Inserts a table at the caret, or after the block when the caret is gone. */
export function insertTable(
  editor: LexicalEditor,
  options?: InsertTableOptions
): void;
/** @deprecated Pass `{ rows, columns, selection }`. */
export function insertTable(
  editor: LexicalEditor,
  rows: number,
  columns?: number,
  selection?: BaseSelection | null
): void;
export function insertTable(
  editor: LexicalEditor,
  options: InsertTableOptions | number = {},
  ...old: [columns?: number, selection?: BaseSelection | null]
): void {
  if (typeof options === 'number') {
    warnOld(
      'insertTable(editor, 3, 4)',
      'insertTable(editor, { rows: 3, columns: 4 })'
    );
    const [columns, selection] = old;
    insertTable(editor, { rows: options, columns, selection });
    return;
  }
  const { rows = 3, columns = 3, selection } = options;
  if (!editor.isEditable()) return;
  if (
    !Number.isInteger(rows) ||
    rows < 1 ||
    rows > maxRows ||
    !Number.isInteger(columns) ||
    columns < 1 ||
    columns > maxColumns
  ) {
    throw new RangeError(
      `insertTable takes 1 to ${maxRows} rows and 1 to ${maxColumns} columns, not ${rows} by ${columns}.`
    );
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
