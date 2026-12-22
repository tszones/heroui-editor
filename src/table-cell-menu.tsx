import type { LexicalEditor, NodeKey } from 'lexical';
import { type RefObject, useCallback } from 'react';
import { useLatest } from './use-latest.ts';
import { useTableMenu } from './use-table-menu.tsx';

/** The menu of one cell below a button that is on the page before it. */
export function TableCellMenu({
  editor,
  cell,
  anchor,
  asked,
  onClosed,
}: {
  editor: LexicalEditor;
  cell: NodeKey;
  anchor: RefObject<HTMLElement | null>;
  /** Opens the menu again each time it changes. */
  asked: number;
  onClosed: () => void;
}) {
  const menu = useTableMenu(editor, { onClosed });
  const open = useLatest(() =>
    menu.open({ kind: 'cells', cell }, anchor.current)
  );
  const mark = useCallback(
    (marker: HTMLElement | null) => {
      if (marker) open.current();
    },
    [open]
  );
  return (
    <>
      <span key={asked} ref={mark} hidden />
      {menu.element}
    </>
  );
}
