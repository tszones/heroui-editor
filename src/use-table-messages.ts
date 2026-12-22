import { mergeRegister } from '@lexical/utils';
import { COMMAND_PRIORITY_EDITOR, type LexicalEditor } from 'lexical';
import { useCallback } from 'react';

import { announce, type Voice } from './announce.ts';
import { formatMessage } from './message-format.ts';
import { TABLE_EVENT_COMMAND, type TableEvent } from './table-events.ts';
import type { TableTracker } from './table-tracker.ts';

function messageFor(
  event: TableEvent,
  ...[{ table: copy }, locale]: Voice
): string {
  if (event.type === 'split') return copy.cellSplit;
  if (event.type === 'merged') {
    const { rows, columns } = event;
    return formatMessage(copy.cellsMerged, { rows, columns }, locale);
  }
  if (event.type === 'sorted') {
    const { column, descending } = event;
    const sorted = descending ? copy.sortedDescending : copy.sortedAscending;
    return formatMessage(sorted, { column }, locale);
  }
  const { position, count } = event;
  const moved = event.axis === 0 ? copy.rowMoved : copy.columnMoved;
  return formatMessage(moved, { position, count }, locale);
}

/** Says which cells are selected, and what a drag or a menu changed. */
export function useTableMessages(editor: LexicalEditor, tracker: TableTracker) {
  return useCallback(() => {
    let selected = '';
    let timer: ReturnType<typeof setTimeout> | undefined;
    return mergeRegister(
      editor.registerCommand(
        TABLE_EVENT_COMMAND,
        (event) => {
          clearTimeout(timer);
          announce(editor, (...voice) => messageFor(event, ...voice));
          return true;
        },
        COMMAND_PRIORITY_EDITOR
      ),
      tracker.subscribe(() => {
        const area = tracker.read()?.area;
        const rows = area ? area.rows.last - area.rows.first + 1 : 0;
        const columns = area ? area.columns.last - area.columns.first + 1 : 0;
        const next = area ? `${rows} ${columns}` : '';
        if (next === selected) return;
        selected = next;
        // Dragging over cells passes many sizes. Only the last one is said.
        clearTimeout(timer);
        if (!next) return;
        timer = setTimeout(() => {
          announce(editor, ({ table }, locale) =>
            formatMessage(table.cellsSelected, { rows, columns }, locale)
          );
        }, 250);
      }),
      () => clearTimeout(timer)
    );
  }, [editor, tracker]);
}
