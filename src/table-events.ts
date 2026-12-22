import { createCommand, type LexicalCommand } from 'lexical';

import type { Axis } from './table-grid.ts';

/** What happened to a table, for people who cannot see it. */
export type TableEvent =
  | { type: 'moved'; axis: Axis; position: number; count: number }
  | { type: 'merged'; rows: number; columns: number }
  | { type: 'split' };

export const TABLE_EVENT_COMMAND: LexicalCommand<TableEvent> =
  createCommand('TABLE_EVENT');
