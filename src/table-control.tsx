import { Button, Popover } from '@heroui/react';
import type { BaseSelection, LexicalEditor, NodeKey } from 'lexical';
import { ChevronDown, Table2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { isBlockAllowed } from './block-access.ts';
import { useFirstMessages } from './first-messages.tsx';
import { captureSelection } from './link-url.ts';
import { TableSize } from './panels-on-demand.tsx';
import { TableCellMenu, whileWriting } from './writing-on-demand.tsx';

function TableActions({
  editor,
  cellKey,
}: {
  editor: LexicalEditor;
  cellKey: NodeKey;
}) {
  const { table } = useFirstMessages();
  const button = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState({ asked: 0, isOpen: false });
  return (
    <>
      <Button
        ref={button}
        size="sm"
        variant="secondary"
        aria-label={table.actions}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        className="gap-1 rounded-md px-2"
        onPress={() =>
          setMenu(({ asked }) => ({ asked: asked + 1, isOpen: true }))
        }
      >
        <Table2 className="size-4 shrink-0" />
        <span>{table.actions}</span>
        <ChevronDown className="size-3 shrink-0" />
      </Button>
      {menu.asked ? (
        <TableCellMenu
          editor={editor}
          cell={cellKey}
          anchor={button}
          asked={menu.asked}
          onClosed={() => setMenu(({ asked }) => ({ asked, isOpen: false }))}
        />
      ) : null}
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
  const { table } = useFirstMessages();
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
              whileWriting(editor, ({ insertTable }) =>
                insertTable(editor, {
                  rows,
                  columns,
                  selection: selection.current,
                })
              );
            }}
          />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
