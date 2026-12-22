import { $isTableCellNode } from '@lexical/table';
import {
  type ElementFormatType,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { $alignCells } from './table-cells.ts';
import { $openEdit } from './table-edit.ts';

export interface CellStyle {
  align?: ElementFormatType;
  /** `top`, `middle` or `bottom`. */
  verticalAlign?: string;
  /** A CSS color. Empty for none. */
  background?: string;
}

/** Changes the look of a cell, or of all selected cells when it is one of them. */
export function setCellStyle(
  editor: LexicalEditor,
  cellKey: NodeKey,
  { align, verticalAlign, background }: CellStyle
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const cells = ($openEdit(cellKey)?.area.cells ?? [])
        .map(({ node }) => node)
        .filter($isTableCellNode);
      if (align !== undefined) $alignCells(cells, align);
      for (const cell of cells) {
        if (verticalAlign !== undefined)
          cell.setVerticalAlign(
            verticalAlign === 'top' ? undefined : verticalAlign
          );
        if (background !== undefined)
          cell.setBackgroundColor(background || null);
      }
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
