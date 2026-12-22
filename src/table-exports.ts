/**
 * Table functions a host can call. Constants, like `block-exports.ts`: a page
 * that does not call them must not download them first.
 */
import { setCellStyle as _setCellStyle } from './table-cells-edit.ts';
import {
  editTable as _editTable,
  getSelectedCell as _getSelectedCell,
} from './table-edit.ts';
import { setTableWidths as _setTableWidths } from './table-widths.ts';

export const editTable = _editTable;
export const getSelectedCell = _getSelectedCell;
export const setCellStyle = _setCellStyle;
export const setTableWidths = _setTableWidths;
