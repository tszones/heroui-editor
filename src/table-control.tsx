import { Button, Dropdown, Label, NumberField, Popover } from '@heroui/react';
import type { BaseSelection, LexicalEditor, NodeKey } from 'lexical';
import { ChevronDown, Table2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { isBlockAllowed } from './block-access.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { captureSelection } from './link-url.ts';
import {
  editTable,
  insertTable,
  maxColumns,
  maxRows,
  tableActions,
} from './table.ts';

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
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="secondary"
        aria-label={table.actions}
        className="gap-1 rounded-md px-2"
      >
        <Table2 className="size-4 shrink-0" />
        <span>{table.actions}</span>
        <ChevronDown className="size-3 shrink-0" />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <Dropdown.Menu
          aria-label={table.actions}
          onAction={(key) =>
            editTable(editor, cellKey, key as keyof typeof tableActions)
          }
        >
          {Object.keys(tableActions).map((id) => (
            <Dropdown.Item
              key={id}
              id={id}
              textValue={table[id as keyof typeof tableActions]}
              variant={id === 'deleteTable' ? 'danger' : 'default'}
            >
              <Label>{table[id as keyof typeof tableActions]}</Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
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
              insertTable(editor, rows, columns, selection.current);
            }}
          />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
