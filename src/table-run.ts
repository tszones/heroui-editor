import { $isTableNode } from '@lexical/table';
import {
  $getNodeByKey,
  type ElementFormatType,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { setCellStyle } from './table-cells-edit.ts';
import { editTable } from './table-edit.ts';
import { readTableFacts, type TableFacts } from './table-facts.ts';
import { type TableAction, tableActions } from './table-operations.ts';
import { changeWidths } from './table-resize.ts';
import { $readTableWidths, setTableWidths } from './table-widths.ts';
import { highlightColors } from './text-style.ts';

/** Fills the page, or ends where the columns do and follows their text. */
function toggleFullWidth(editor: LexicalEditor, { table, fit }: TableFacts) {
  const widths = editor.getEditorState().read(() => {
    const node = $getNodeByKey(table);
    return $isTableNode(node) ? $readTableWidths(node).widths : null;
  });
  setTableWidths(
    editor,
    table,
    fit ? { widths, fit: false } : { widths: null, fit: true }
  );
}

const isAction = (id: string): id is TableAction => id in tableActions;

/** Runs one entry of a table menu on the selected cells. */
export function runTableAction(
  editor: LexicalEditor,
  cellKey: NodeKey,
  id: string,
  {
    locale,
    resizeWithKeys,
  }: {
    locale: string;
    resizeWithKeys: (table: NodeKey, column: number) => void;
  }
): void {
  if (isAction(id)) {
    editTable(editor, cellKey, id, { locale });
    return;
  }
  const facts = readTableFacts(editor, cellKey);
  if (!facts) return;
  const { table, columns } = facts;
  const [kind, value] = id.split(':');
  if (kind === 'align')
    setCellStyle(editor, cellKey, { align: value as ElementFormatType });
  else if (kind === 'valign')
    setCellStyle(editor, cellKey, { verticalAlign: value });
  else if (kind === 'fill') {
    const color = highlightColors.find(({ name }) => name === value);
    setCellStyle(editor, cellKey, { background: color?.id ?? '' });
  } else if (id === 'width:keys') resizeWithKeys(table, columns.last);
  else if (id === 'width:fit') changeWidths(editor, table, 'fit', columns);
  else if (id === 'width:even') changeWidths(editor, table, 'even', columns);
  else if (id === 'table:even') changeWidths(editor, table, 'even', null);
  else if (id === 'table:full') toggleFullWidth(editor, facts);
}
