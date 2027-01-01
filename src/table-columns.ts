import {
  $computeTableMapSkipCellCheck,
  $isTableNode,
  TableCellHeaderStates,
  type TableCellNode,
} from '@lexical/table';
import type { LexicalNode, NodeKey } from 'lexical';
import { $isFocusCell } from './table-focus.ts';
import { isNumberColumn, sumCells } from './table-numbers.ts';

export interface TableColumn {
  label: string;
  isNumber: boolean;
  /** The column the writer singled out. */
  isFocus: boolean;
  total: string | null;
}

interface TableFigures {
  columns: TableColumn[];
  /** First column of every cell. */
  cells: Map<NodeKey, number>;
}

/** Header labels, number columns and sums, with merged cells counted once. */
export function $tableFigures(table: LexicalNode): TableFigures {
  const cells = new Map<NodeKey, number>();
  if (!$isTableNode(table)) return { columns: [], cells };
  const [map] = $computeTableMapSkipCellCheck(table, null, null);
  const headers: string[] = [];
  const focused = new Set<number>();
  const bodies: string[][] = [];
  const isHeaderRow = (row: (typeof map)[number]) =>
    row.every(({ cell }) => cell.hasHeaderState(TableCellHeaderStates.ROW));
  for (const [y, row] of map.entries()) {
    const header = y === 0 && isHeaderRow(row);
    for (const [x, entry] of row.entries()) {
      bodies[x] ??= [];
      if (!entry || entry.startRow !== y || entry.startColumn !== x) continue;
      const cell: TableCellNode = entry.cell;
      cells.set(cell.getKey(), x);
      if (y === 0 && $isFocusCell(cell)) focused.add(x);
      const text = cell.getTextContent().trim();
      if (header) headers[x] = text;
      else bodies[x].push(text);
    }
  }
  return {
    cells,
    columns: bodies.map((texts, x) => {
      const isNumber = isNumberColumn(texts);
      return {
        label: headers[x] ?? '',
        isNumber,
        // The last column until the writer picks one.
        isFocus: focused.size ? focused.has(x) : x === bodies.length - 1,
        total: isNumber ? sumCells(texts) : null,
      };
    }),
  };
}
