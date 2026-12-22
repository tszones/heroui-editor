import { Table2, TableCellsMerge, TableCellsSplit } from 'lucide-react';
import { useRef } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import { IconButton } from './icon-button.tsx';
import { useSelectionToolbar } from './selection-toolbar-context.tsx';
import { $canEditTable, editTable } from './table-edit.ts';
import { useEditorSelector } from './use-editor-selector.ts';
import { useTableMenu } from './use-table-menu.tsx';

/** Merge or split, and the table menu. Renders nothing outside of cells. */
export function SelectionCellsTools() {
  const { can, editor } = useSelectionToolbar();
  const { table } = useEditorMessages();
  const cell = useEditorSelector((state) => state.selection.tableCellKey);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useTableMenu(editor);
  if (!can.cells || !cell) return null;
  const action = editor
    .getEditorState()
    .read(() =>
      (['merge', 'split'] as const).find((id) => $canEditTable(cell, id))
    );
  return (
    <>
      {action ? (
        <IconButton
          label={table[action]}
          icon={action === 'split' ? TableCellsSplit : TableCellsMerge}
          onPress={() => editTable(editor, cell, action)}
        />
      ) : null}
      <IconButton
        ref={button}
        label={table.actions}
        icon={Table2}
        aria-haspopup="menu"
        onPress={() => menu.open({ kind: 'cells', cell }, button.current)}
      />
      {menu.element}
    </>
  );
}
