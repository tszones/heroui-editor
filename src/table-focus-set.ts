import { $computeTableMapSkipCellCheck, $isTableNode } from '@lexical/table';
import {
  $getNodeByKey,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { $setFocusCell } from './table-focus.ts';

/** Singles out one column of a table for styles that show it. */
export function setFocusColumn(
  editor: LexicalEditor,
  tableKey: NodeKey,
  column: number
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const table = $getNodeByKey(tableKey);
      if (!$isTableNode(table)) return;
      const [[top = []]] = $computeTableMapSkipCellCheck(table, null, null);
      // A merged cell covers several columns.
      const chosen = top[column]?.cell;
      for (const { cell } of top) $setFocusCell(cell, cell.is(chosen));
    },
    {
      tag: [
        HISTORY_PUSH_TAG,
        SKIP_DOM_SELECTION_TAG,
        SKIP_SCROLL_INTO_VIEW_TAG,
      ],
    }
  );
}
