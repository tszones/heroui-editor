/** What a host can do with tables. */
export type { CellStyle } from './table-cells-edit.ts';
export {
  editTable,
  getSelectedCell,
  setCellStyle,
  setTableWidths,
} from './table-exports.ts';
export { insertTable } from './table-insert-command.ts';
export type { TableAction } from './table-operations.ts';
export type { TableWidths } from './table-widths.ts';
