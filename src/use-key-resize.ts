import {
  COMMAND_PRIORITY_EDITOR,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { useCallback, useState } from 'react';

import { focusDocument } from './block-focus.ts';
import { RESIZE_COLUMN_COMMAND } from './table-events.ts';
import { stepColumnEdge } from './table-resize.ts';
import type { ResizeKeys } from './table-resize-handle.tsx';
import type { TableTracker } from './table-tracker.ts';
import { useLatest } from './use-latest.ts';

/** Changes the width of one column with the arrow keys. */
export function useKeyResize(editor: LexicalEditor, tracker: TableTracker) {
  const [keys, setKeys] = useState<(ResizeKeys & { column: number }) | null>(
    null
  );
  const start = useLatest((table: NodeKey, column: number) => {
    const steps = stepColumnEdge(editor, tracker, table, column);
    if (!steps) return false;
    setKeys({
      column,
      onStep: steps.onStep,
      onEnd: (keep, isDone) => {
        steps.onEnd(keep);
        setKeys(null);
        // A click elsewhere ends it as well, and keeps the focus there.
        if (isDone) focusDocument(editor);
      },
    });
    return true;
  });
  const listen = useCallback(
    () =>
      editor.registerCommand(
        RESIZE_COLUMN_COMMAND,
        ({ table, column }) => start.current(table, column),
        COMMAND_PRIORITY_EDITOR
      ),
    [editor, start]
  );
  return { keys, listen };
}
