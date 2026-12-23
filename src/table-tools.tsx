import type { NodeKey } from 'lexical';
import { useCallback, useRef, useState } from 'react';

import { registerTableKeys } from './table-keys.ts';
import { type TableToolsProps, TableToolsView } from './table-tools-view.tsx';
import { TableTracker } from './table-tracker.ts';
import { useKeyResize } from './use-key-resize.ts';
import { useLatest } from './use-latest.ts';
import { useScrollArea } from './use-scroll-area.ts';
import { useTableMenu } from './use-table-menu.tsx';
import { useTableMessages } from './use-table-messages.ts';

/**
 * Handles, insert buttons, column widths and drags of the table in use. Without
 * `controls` only the selected cells are framed.
 */
export function TableTools({
  editor,
  controls,
}: Pick<TableToolsProps, 'editor' | 'controls'>) {
  const containerRef = useRef<HTMLElement | null>(null);
  const [tracker] = useState(() => new TableTracker(editor));
  const listen = useTableMessages(editor, tracker);
  const menu = useTableMenu(editor);
  const { keys, listen: listenResize } = useKeyResize(editor, tracker);
  const openMenu = useLatest((cell: NodeKey) => {
    const element = editor.getElementByKey(cell);
    if (element) menu.open({ kind: 'cells', cell }, element);
  });
  const bind = useCallback(
    (container: HTMLDivElement) => {
      containerRef.current = container;
      const cleanups = [
        tracker.start(container),
        listen(),
        listenResize(),
        registerTableKeys(editor, (cell) => openMenu.current(cell)),
      ];
      return () => {
        for (const cleanup of cleanups) cleanup();
        containerRef.current = null;
      };
    },
    [editor, listen, listenResize, openMenu, tracker]
  );
  return (
    <>
      <span ref={useScrollArea(bind)} hidden />
      <TableToolsView
        controls={controls}
        editor={editor}
        tracker={tracker}
        containerRef={containerRef}
        resize={keys}
      />
      {menu.element}
    </>
  );
}
