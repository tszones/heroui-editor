import { $isTableCellNode } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import { $getNodeByKey, type LexicalEditor } from 'lexical';
import { type MouseEvent, useCallback, useMemo, useRef } from 'react';

import { focusDocument } from './block-focus.ts';
import { exportQuickly } from './document-json.ts';
import { PinnedTableHeader } from './table-pinned-header.ts';
import { useScrollArea } from './use-scroll-area.ts';

/**
 * The header of a long table, shown at the top while its rows scroll past. It
 * also makes changes to a long table quick to report.
 */
function usePinnedTableHeader(editor: LexicalEditor) {
  const host = useRef<HTMLDivElement>(null);
  const pinned = useMemo(() => new PinnedTableHeader(editor), [editor]);
  const bind = useCallback(
    (container: HTMLElement) =>
      host.current
        ? mergeRegister(
            pinned.start(container, host.current),
            exportQuickly(editor)
          )
        : undefined,
    [editor, pinned]
  );
  /** Editing happens in the document, so a click goes to the real cell. */
  const onClick = (event: MouseEvent) => {
    const key =
      event.target instanceof Element ? pinned.cellAt(event.target) : null;
    if (!key || !editor.isEditable()) return;
    event.preventDefault();
    editor.update(() => {
      const cell = $getNodeByKey(key);
      if ($isTableCellNode(cell)) cell.selectEnd();
    });
    focusDocument(editor);
  };
  return {
    bind,
    element: (
      <div
        ref={host}
        hidden
        aria-hidden
        data-table-pinned
        className="fixed top-0 left-0 z-10 overflow-hidden bg-[var(--editor-canvas-fill,var(--background))] in-data-block-dragging:invisible print:hidden"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
      />
    ),
  };
}

/** Put it inside the area that scrolls. */
export function TableHeaderPin({ editor }: { editor: LexicalEditor }) {
  const header = usePinnedTableHeader(editor);
  return (
    <>
      {header.element}
      {/* After the header, which has to be there when the area is found. */}
      <span ref={useScrollArea(header.bind)} hidden />
    </>
  );
}
