import { $isTableCellNode } from '@lexical/table';
import {
  $isElementNode,
  type ElementFormatType,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import type { TableLines } from './table-area.ts';
import { $openEdit } from './table-edit.ts';
import type { Axis } from './table-grid.ts';
import { headerLines, type LineRange } from './table-lines.ts';
import {
  type TableAction,
  tableActions,
  tableOperations,
} from './table-operations.ts';
import { $readTableWidths } from './table-widths.ts';

/** What a table menu shows and offers for the selected cells. */
export interface TableFacts {
  table: NodeKey;
  rows: LineRange;
  columns: LineRange;
  can: ReadonlySet<TableAction>;
  headerRow: boolean;
  headerColumn: boolean;
  /** Shared by all cells, or null where they differ. */
  align: ElementFormatType | null;
  verticalAlign: string | null;
  background: string | null;
  fit: boolean;
  hasWidths: boolean;
  /** The first column stays in view. */
  isFrozen: boolean;
  /** The first column is on the right. */
  isRtl: boolean;
}

const shared = <Value>(values: Value[]): Value | null =>
  values.every((value) => value === values[0]) ? (values[0] ?? null) : null;

export function readTableFacts(
  editor: LexicalEditor,
  cellKey: NodeKey,
  lines?: TableLines
): TableFacts | null {
  return editor.getEditorState().read(() => {
    const edit = $openEdit(cellKey, { lines });
    if (!edit) return null;
    const { table, grid, area } = edit;
    const element = editor.getElementByKey(table.getKey());
    const nodes = area.cells.map(({ node }) => node).filter($isTableCellNode);
    const actions = Object.keys(tableActions) as TableAction[];
    const isHeader = (axis: Axis, range: LineRange) =>
      range.last < headerLines(grid, axis);
    return {
      table: table.getKey(),
      rows: area.rows,
      columns: area.columns,
      can: new Set(actions.filter((id) => tableOperations[id].can(edit))),
      headerRow: isHeader(0, area.rows),
      headerColumn: isHeader(1, area.columns),
      align: shared(
        nodes.flatMap((node) =>
          node
            .getChildren()
            .flatMap((child) =>
              $isElementNode(child) ? [child.getFormatType()] : []
            )
        )
      ),
      verticalAlign: shared(nodes.map((node) => node.getVerticalAlign() ?? '')),
      background: shared(nodes.map((node) => node.getBackgroundColor() ?? '')),
      fit: $readTableWidths(table).fit,
      hasWidths: table.getColWidths() !== undefined,
      isFrozen: table.getFrozenColumns() > 0,
      isRtl: element !== null && getComputedStyle(element).direction === 'rtl',
    };
  });
}
