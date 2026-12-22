import {
  $computeTableMapSkipCellCheck,
  $isTableNode,
  type TableCellNode,
} from '@lexical/table';
import {
  $getNodeByKey,
  $getState,
  $setState,
  createState,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

/** Kept on the top cell, so the mark moves with its column. */
const focusState = createState('focusColumn', {
  parse: (value) => value === true,
});

export function $isFocusCell(cell: TableCellNode): boolean {
  return $getState(cell, focusState);
}

export function $markFocusCell(cell: TableCellNode): void {
  $setState(cell, focusState, true);
}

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
      for (const [x, { cell }] of top.entries())
        if ($getState(cell, focusState) !== (x === column))
          $setState(cell, focusState, x === column);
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
