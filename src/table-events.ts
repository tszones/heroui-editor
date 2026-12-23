import {
  $getEditor,
  createCommand,
  type LexicalCommand,
  type NodeKey,
} from 'lexical';

import type { Axis } from './table-grid.ts';

/** What happened to a table, for people who cannot see it. */
export type TableEvent =
  | { type: 'moved'; axis: Axis; position: number; count: number }
  | { type: 'merged'; rows: number; columns: number }
  | { type: 'split' }
  | { type: 'sorted'; column: number; descending: boolean };

export const TABLE_EVENT_COMMAND: LexicalCommand<TableEvent> =
  createCommand('TABLE_EVENT');

/** Lets the arrow keys change the width of a column, whichever menu asked. */
export const RESIZE_COLUMN_COMMAND: LexicalCommand<{
  table: NodeKey;
  column: number;
}> = createCommand('RESIZE_COLUMN');

/** Tells people who cannot see the table. */
export const $announce = (event: TableEvent) =>
  $getEditor().dispatchCommand(TABLE_EVENT_COMMAND, event);
