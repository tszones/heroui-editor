import {
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  TableCellHeaderStates,
  type TableCellNode,
} from '@lexical/table';
import type { LexicalNode } from 'lexical';

function $firstColumn(table: LexicalNode): TableCellNode[] {
  if (!$isTableNode(table)) return [];
  return table
    .getChildren()
    .filter($isTableRowNode)
    .map((row) => row.getFirstChild())
    .filter($isTableCellNode);
}

/** The first column is a header when every cell in it says so. */
export function $readSideHeader(table: LexicalNode): boolean {
  const cells = $firstColumn(table);
  return (
    cells.length > 0 &&
    cells.every((cell) => cell.hasHeaderState(TableCellHeaderStates.COLUMN))
  );
}

/** Uses the header state of the cells, so other editors and HTML keep it. */
export function $setSideHeader(table: LexicalNode, value: boolean): void {
  for (const cell of $firstColumn(table))
    cell.setHeaderStyles(
      value ? TableCellHeaderStates.COLUMN : TableCellHeaderStates.NO_STATUS,
      TableCellHeaderStates.COLUMN
    );
}
