import {
  $isTableCellNode,
  $isTableNode,
  type TableSelection,
} from '@lexical/table';
import {
  $findMatchingParent,
  $getNodeByKey,
  type ElementNode,
  type LexicalNode,
} from 'lexical';

import { $areaOf } from './table-area.ts';
import { $readGrid, slotsOf } from './table-grid.ts';
import { writeCells } from './table-text.ts';

const $textOf = (cell: ElementNode) =>
  cell
    .getChildren()
    .map((block: LexicalNode) => block.getTextContent())
    .join('\n');

/**
 * Selected cells as spreadsheets write them: tabs between columns and a line
 * for each row. What a merged cell covers stays empty, so that the columns
 * line up. One cell alone is just its text.
 */
export function $selectedCellsText(selection: TableSelection): string | null {
  const table = $getNodeByKey(selection.tableKey);
  const cell = $findMatchingParent(
    selection.anchor.getNode(),
    $isTableCellNode
  );
  if (!$isTableNode(table) || !cell) return null;
  const grid = $readGrid(table);
  const { rows, columns, cells } = $areaOf(grid, cell);
  if (cells.length === 1) return $textOf(cell);
  const lines = slotsOf(grid).slice(rows.first, rows.last + 1);
  return writeCells(
    lines.map((line, row) =>
      line.slice(columns.first, columns.last + 1).map((slot, column) => {
        const [y, x] = slot?.start ?? [];
        const isStart = y === rows.first + row && x === columns.first + column;
        return isStart && slot?.node ? $textOf(slot.node) : '';
      })
    )
  );
}
