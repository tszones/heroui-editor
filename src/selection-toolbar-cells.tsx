import { Button, Tooltip } from '@heroui/react';
import { Table2, TableCellsMerge, TableCellsSplit } from 'lucide-react';
import { useRef } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import { useSelectionToolbar } from './selection-toolbar-context.tsx';
import { $canEditTable, editTable } from './table-edit.ts';
import { useEditorSelector } from './use-editor-selector.ts';
import { useTableMenu } from './use-table-menu.tsx';

const buttonClassName = 'size-8 min-w-8 rounded-md';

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
  const Icon = action === 'split' ? TableCellsSplit : TableCellsMerge;
  return (
    <>
      {action ? (
        <Tooltip delay={600}>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={table[action]}
            className={buttonClassName}
            onPress={() => editTable(editor, cell, action)}
          >
            <Icon aria-hidden="true" className="size-4" />
          </Button>
          <Tooltip.Content>{table[action]}</Tooltip.Content>
        </Tooltip>
      ) : null}
      <Tooltip delay={600}>
        <Button
          ref={button}
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={table.actions}
          aria-haspopup="menu"
          className={buttonClassName}
          onPress={() => menu.open({ kind: 'cells', cell }, button.current)}
        >
          <Table2 aria-hidden="true" className="size-4" />
        </Button>
        <Tooltip.Content>{table.actions}</Tooltip.Content>
      </Tooltip>
      {menu.element}
    </>
  );
}
