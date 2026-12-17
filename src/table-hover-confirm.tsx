import type { LexicalEditor, NodeKey } from 'lexical';
import { useState } from 'react';

import { TableDeleteColumnDialog } from './table-delete-dialog.tsx';
import { editTable } from './table-edit.ts';
import { TableHoverActions } from './table-hover.tsx';
import { focusTableCell } from './table-hover-dom.ts';
import type { TableHoverSelection } from './table-hover-measure.ts';

/** Hover rails plus the confirmation dialog used before deleting a column. */
export function TableHoverActionsWithConfirm({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: TableHoverSelection | null;
}) {
  const [pendingDelete, setPendingDelete] = useState<NodeKey | null>(null);
  const restoreFocus = (cellKey: NodeKey) => {
    requestAnimationFrame(() => focusTableCell(editor, cellKey));
  };
  const cancelDelete = () => {
    const cellKey = pendingDelete;
    setPendingDelete(null);
    if (cellKey) restoreFocus(cellKey);
  };
  const confirmDelete = () => {
    const cellKey = pendingDelete;
    if (!cellKey) return;
    setPendingDelete(null);
    editTable(editor, cellKey, 'deleteColumn');
    restoreFocus(cellKey);
  };
  const onAction = (
    cellKey: NodeKey,
    action: Parameters<typeof editTable>[2]
  ) => {
    if (action === 'deleteColumn') {
      setPendingDelete(cellKey);
      return;
    }
    editTable(editor, cellKey, action);
  };
  return (
    <>
      {selection && pendingDelete === null ? (
        <TableHoverActions selection={selection} onAction={onAction} />
      ) : null}
      <TableDeleteColumnDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) cancelDelete();
        }}
        onConfirm={confirmDelete}
      />
    </>
  );
}
