import type { TableCellNode } from '@lexical/table';
import { $getState, $setState, createState } from 'lexical';

/** Kept on the top cell, so the mark moves with its column. */
const focusState = createState('focusColumn', {
  parse: (value) => value === true,
});

export function $isFocusCell(cell: TableCellNode): boolean {
  return $getState(cell, focusState);
}

export function $setFocusCell(cell: TableCellNode, value: boolean): void {
  if ($getState(cell, focusState) !== value) $setState(cell, focusState, value);
}
