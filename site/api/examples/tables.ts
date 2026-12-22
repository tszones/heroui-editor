import {
  type CellStyle,
  getSelectedCell,
  setCellStyle,
  setTableWidths,
  type TableWidths,
} from 'heroui-editor';
import { editor } from './your-app.ts';

export function tables() {
  // #region getSelectedCell
  const cell = getSelectedCell(editor);
  // #endregion
  if (!cell) return;
  // #region setCellStyle CellStyle
  const total: CellStyle = { align: 'end', background: 'var(--default)' };
  setCellStyle(editor, cell, total);
  // #endregion
  // #region setTableWidths TableWidths
  const narrow: TableWidths = { widths: [160, 80, 80], fit: true };
  setTableWidths(editor, cell, narrow);
  // #endregion
}
