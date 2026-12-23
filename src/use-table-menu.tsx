import { useLocale } from '@heroui/react';
import type { LexicalEditor, NodeKey } from 'lexical';
import { type RefObject, useMemo, useRef, useState } from 'react';

import { ActionMenu } from './action-menu.tsx';
import { rememberPlace } from './block-focus.ts';
import { useEditorMessages } from './editor-messages.tsx';
import type { TableLines } from './table-area.ts';
import { readTableFacts } from './table-facts.ts';
import { type TableMenuKind, tableMenuEntries } from './table-menu-model.ts';
import { runTableAction } from './table-run.ts';

export interface TableMenuSession {
  kind: TableMenuKind;
  cell: NodeKey;
  /** What a handle stands for. Otherwise the selected cells count. */
  lines?: TableLines;
  /** Opens at a point on the screen instead of at the anchor. */
  point?: { left: number; top: number };
}

function TableMenu({
  editor,
  session,
  anchor,
  isOpen,
  onAction,
  onClose,
}: {
  editor: LexicalEditor;
  session: TableMenuSession;
  anchor: RefObject<HTMLElement | null>;
  isOpen: boolean;
  onAction: (id: string) => void;
  onClose: () => void;
}) {
  const messages = useEditorMessages();
  // The menu keeps its rows while it closes, though the table has changed.
  const menu = useMemo(() => {
    const facts = readTableFacts(editor, session.cell, session.lines);
    return facts ? tableMenuEntries(session.kind, { messages, facts }) : [];
  }, [editor, messages, session]);
  return (
    <ActionMenu
      menu={menu}
      label={messages.table.actions}
      anchor={anchor}
      isOpen={isOpen}
      onAction={onAction}
      onClose={onClose}
    />
  );
}

/** Opens a table menu, and returns to the cells once something was done. */
export function useTableMenu(editor: LexicalEditor, onClosed = () => {}) {
  const [session, setSession] = useState<TableMenuSession | null>(null);
  const [isOpen, setOpen] = useState(false);
  const { locale } = useLocale();
  const point = useRef<HTMLSpanElement>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const goBack = useRef(() => {});

  const close = (action?: string) => {
    setOpen(false);
    onClosed();
    // The keys go to the end of the column, not back to the text.
    if (action !== 'width:keys') requestAnimationFrame(goBack.current);
  };
  const element = session && (
    <>
      {session.point ? (
        <span
          ref={point}
          aria-hidden
          className="pointer-events-none fixed size-px"
          style={session.point}
        />
      ) : null}
      <TableMenu
        editor={editor}
        session={session}
        anchor={session.point ? point : anchor}
        isOpen={isOpen}
        onAction={(id) => {
          close(id);
          const { lines } = session;
          runTableAction(editor, session.cell, id, { lines, locale });
        }}
        onClose={close}
      />
    </>
  );
  return {
    /** The menu that is open, so its handle can stay in place. */
    session: isOpen ? session : null,
    open: (next: TableMenuSession, button?: HTMLElement | null) => {
      anchor.current = button ?? null;
      goBack.current = rememberPlace(editor);
      setSession(next);
      setOpen(true);
    },
    element,
  };
}
