'use client';

/**
 * Table nodes and operations. The editor registers the node classes through
 * `TableExtension`; a host that passes its own `nodes` must use these classes,
 * not another install of `@lexical/table`.
 */
export {
  registerTablePlugin,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
export { editTable, tableActions } from './table-edit.ts';
export {
  $selectedCell,
  insertTable,
  maxColumns,
  maxRows,
} from './table-insert.ts';
