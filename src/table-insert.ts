import {
  $getTableCellNodeFromLexicalNode,
  $isTableSelection,
} from '@lexical/table';
import { $getSelection, $isRangeSelection } from 'lexical';

export const maxRows = 2000;
export const maxColumns = 20;

/** The table cell that owns the current range or table selection. */
export function $selectedCell() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) && !$isTableSelection(selection))
    return null;
  return $getTableCellNodeFromLexicalNode(selection.anchor.getNode());
}

export interface ImportedTableCell {
  colSpan?: number;
}
export interface ImportedTableRow {
  cells: ArrayLike<ImportedTableCell>;
}
export interface ImportedTable {
  rows: ArrayLike<ImportedTableRow>;
  remove(): void;
}
export interface TableImportDocument {
  querySelectorAll(selector: 'table'): ArrayLike<ImportedTable>;
}
