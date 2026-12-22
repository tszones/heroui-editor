import { Button, Label, NumberField, Popover } from '@heroui/react';
import type { BaseSelection, LexicalEditor, NodeKey } from 'lexical';
import { ChevronDown, Table2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { isBlockAllowed } from './block-access.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { captureSelection } from './link-url.ts';
import { insertTable, maxColumns, maxRows } from './table-insert.ts';
import { useTableMenu } from './use-table-menu.tsx';

function TableSize({
  onInsert,
}: {
  onInsert: (rows: number, columns: number) => void;
}) {
  const { table } = useEditorMessages();
  const [rows, setRows] = useState(3);
  const [columns, setColumns] = useState(3);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (rows && columns) onInsert(rows, columns);
      }}
    >
      <div className="flex gap-3">
        {(
          [
            [table.rows, rows, maxRows, setRows],
            [table.columns, columns, maxColumns, setColumns],
          ] as const
        ).map(([name, value, max, setValue]) => (
          <NumberField
            key={name}
            className="w-30"
            minValue={1}
            maxValue={max}
            value={value}
            onChange={setValue}
          >
            <Label>{name}</Label>
            <NumberField.Group>
              <NumberField.DecrementButton className="w-9" />
              <NumberField.Input className="px-0 text-center tabular-nums" />
              <NumberField.IncrementButton className="w-9" />
            </NumberField.Group>
          </NumberField>
        ))}
      </div>
      <Button
        size="sm"
        type="submit"
        isDisabled={!rows || !columns}
        className="rounded-md"
      >
        {table.insert}
      </Button>
    </form>
  );
}

function TableActions({
  editor,
  cellKey,
}: {
  editor: LexicalEditor;
  cellKey: NodeKey;
}) {
  const { table } = useEditorMessages();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useTableMenu(editor);
  return (
    <>
      <Button
        ref={button}
        size="sm"
        variant="secondary"
        aria-label={table.actions}
        aria-haspopup="menu"
        aria-expanded={menu.session !== null}
        className="gap-1 rounded-md px-2"
        onPress={() =>
          menu.open({ kind: 'cells', cell: cellKey }, button.current)
        }
      >
        <Table2 className="size-4 shrink-0" />
        <span>{table.actions}</span>
        <ChevronDown className="size-3 shrink-0" />
      </Button>
      {menu.element}
    </>
  );
}

export function TableControl({
  editor,
  cellKey,
}: {
  editor: LexicalEditor;
  cellKey: NodeKey | null;
}) {
  const { table } = useEditorMessages();
  const selection = useRef<BaseSelection | null>(null);
  const [open, setOpen] = useState(false);
  if (cellKey) return <TableActions editor={editor} cellKey={cellKey} />;
  if (!isBlockAllowed(editor, 'table')) return null;
  return (
    <Popover
      isOpen={open}
      onOpenChange={(next) => {
        if (next) selection.current = captureSelection(editor);
        setOpen(next);
      }}
    >
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={table.insert}
        className="rounded-md"
      >
        <Table2 className="size-4" />
      </Button>
      <Popover.Content data-editor-overlay="" placement="bottom start">
        <Popover.Dialog aria-label={table.insert}>
          <TableSize
            onInsert={(rows, columns) => {
              setOpen(false);
              insertTable(editor, {
                rows,
                columns,
                selection: selection.current,
              });
            }}
          />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
