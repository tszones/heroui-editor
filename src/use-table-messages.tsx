import { mergeRegister } from '@lexical/utils';
import { COMMAND_PRIORITY_EDITOR, type LexicalEditor } from 'lexical';
import { useCallback, useState } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import { TABLE_EVENT_COMMAND, type TableEvent } from './table-events.ts';
import type { TableTracker } from './table-tracker.ts';
import { useLatest } from './use-latest.ts';

type Copy = ReturnType<typeof useEditorMessages>['table'];

const fill = (text: string, values: Record<string, number>) =>
  text.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));

function messageFor(event: TableEvent, copy: Copy): string {
  if (event.type === 'split') return copy.cellSplit;
  if (event.type === 'merged') {
    const { rows, columns } = event;
    return fill(copy.cellsMerged, { rows, columns });
  }
  const { position, count } = event;
  return fill(event.axis === 0 ? copy.rowMoved : copy.columnMoved, {
    position,
    count,
  });
}

/** Says which cells are selected, and what a drag or a menu changed. */
export function useTableMessages(editor: LexicalEditor, tracker: TableTracker) {
  const [message, setMessage] = useState('');
  const messages = useLatest(useEditorMessages());
  const listen = useCallback(() => {
    let selected = '';
    let timer: ReturnType<typeof setTimeout> | undefined;
    return mergeRegister(
      editor.registerCommand(
        TABLE_EVENT_COMMAND,
        (event) => {
          clearTimeout(timer);
          setMessage(messageFor(event, messages.current.table));
          return true;
        },
        COMMAND_PRIORITY_EDITOR
      ),
      tracker.subscribe(() => {
        const area = tracker.read()?.area;
        const next = area
          ? fill(messages.current.table.cellsSelected, {
              rows: area.rows.last - area.rows.first + 1,
              columns: area.columns.last - area.columns.first + 1,
            })
          : '';
        if (next === selected) return;
        selected = next;
        // Dragging over cells passes many sizes. Only the last one is said.
        clearTimeout(timer);
        if (next) timer = setTimeout(() => setMessage(next), 250);
      }),
      () => clearTimeout(timer)
    );
  }, [editor, messages, tracker]);
  return {
    listen,
    element: (
      <output className="sr-only" data-table-messages>
        {message}
      </output>
    ),
  };
}
