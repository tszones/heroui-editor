import { $isTableNode } from '@lexical/table';
import {
  $getNodeByKey,
  type ElementFormatType,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { focusDocument } from './block-focus.ts';
import { styleLines } from './table-cells-edit.ts';
import { type EditOptions, editLines } from './table-edit.ts';
import { RESIZE_COLUMN_COMMAND } from './table-events.ts';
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
  options: EditOptions = {}
): void {
  if (isAction(id)) {
    editLines(editor, cellKey, id, options);
    return;
  }
  const { lines } = options;
  const facts = readTableFacts(editor, cellKey, lines);
  if (!facts) return;
  const { table, columns } = facts;
  const [kind, value] = id.split(':');
  if (kind === 'align')
    styleLines(editor, cellKey, { align: value as ElementFormatType }, lines);
  else if (kind === 'valign')
    styleLines(editor, cellKey, { verticalAlign: value }, lines);
  else if (kind === 'fill') {
    const color = highlightColors.find(({ name }) => name === value);
    styleLines(editor, cellKey, { background: color?.id ?? '' }, lines);
  } else if (id === 'width:keys') {
    const target = { table, column: columns.last };
    if (!editor.dispatchCommand(RESIZE_COLUMN_COMMAND, target))
      focusDocument(editor);
  } else if (id === 'width:fit') changeWidths(editor, table, 'fit', columns);
  else if (id === 'width:even') changeWidths(editor, table, 'even', columns);
  else if (id === 'table:even') changeWidths(editor, table, 'even', null);
  else if (id === 'table:full') toggleFullWidth(editor, facts);
}
