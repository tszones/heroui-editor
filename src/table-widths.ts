import { $isTableNode, type TableNode } from '@lexical/table';
import {
  $findMatchingParent,
  $getNodeByKey,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

import { $readBlockLook, $writeBlockLook } from './block-style-state.ts';
import { $readGrid } from './table-grid.ts';

/** Room for the padding of a cell and a few letters, in px. */
export const minColumnWidth = 48;
const maxColumnWidth = 4000;

/** Saved widths, in px, and whether the table ends where its columns do. */
export interface TableWidths {
  widths: readonly number[] | null;
  /** False for a table that fills the page. */
  fit: boolean;
}

const total = (widths: readonly number[]) =>
  widths.reduce((sum, width) => sum + width, 0);
const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);

/** Whole pixels that keep every column edge within half a pixel. */
export function wholeWidths(widths: readonly number[]): number[] {
  let edge = 0;
  return widths.map((width) => {
    const start = Math.round(edge);
    edge += width;
    return Math.round(edge) - start;
  });
}

/**
 * The widths after the end of a column moved by `delta`.
 *
 * `room` is the width of the page for a table that fills it. There the next
 * column gives way first and takes what is left over. Without `room` only the
 * column itself changes.
 */
export function resizeColumn(
  widths: readonly number[],
  column: number,
  delta: number,
  room: number | null
): number[] {
  const next = [...widths];
  next[column] = clamp(widths[column] + delta, minColumnWidth, maxColumnWidth);
  const change = next[column] - widths[column];
  const beside = column + 1;
  if (room === null || beside >= widths.length) return next;
  // Part of the table that already reaches past the page, or is still free.
  const beyond = total(widths) - room;
  const given = change < 0 ? Math.min(0, change + Math.max(0, beyond)) : change;
  if (change > 0 && beyond > 0.5) return next;
  next[beside] = Math.max(
    Math.min(widths[beside], minColumnWidth),
    widths[beside] - given
  );
  return next;
}

/** Gives a column its own width. In a full table its neighbor takes the rest. */
export function fitColumn(
  widths: readonly number[],
  column: number,
  width: number,
  room: number | null
): number[] {
  const delta = width - widths[column];
  if (room === null || column + 1 < widths.length || column === 0)
    return resizeColumn(widths, column, delta, room);
  // The last column has its neighbor on the other side.
  return resizeColumn([...widths].reverse(), 0, delta, room).reverse();
}

/** The same width for some columns, without changing the table. */
export function evenWidths(
  widths: readonly number[],
  { first, last }: { first: number; last: number }
): number[] {
  const own = widths.slice(first, last + 1);
  return widths.map((width, column) =>
    column < first || column > last ? width : total(own) / own.length
  );
}

/** Must run inside `editor.read` or an update. */
export function $readTableWidths(table: TableNode): TableWidths {
  return {
    widths: table.getColWidths() ?? null,
    fit: $readBlockLook(table).options.fitContent === true,
  };
}

export function $writeTableWidths(
  table: TableNode,
  { widths, fit }: TableWidths
): void {
  const saved = table.getColWidths() ?? null;
  const same =
    widths?.length === saved?.length &&
    (widths ?? []).every((width, column) => width === saved?.[column]);
  if (!same) table.setColWidths(widths ? [...widths] : undefined);
  const { options } = $readBlockLook(table);
  if ((options.fitContent === true) !== fit)
    $writeBlockLook(table, { options: { ...options, fitContent: fit } });
}

const $tableOf = (key: NodeKey) => {
  const node = $getNodeByKey(key);
  return node && $findMatchingParent(node, $isTableNode);
};

/**
 * Sets the widths of the table with this key, or of the table around a cell.
 * One undo step. The caret and the scroll position stay.
 */
export function setTableWidths(
  editor: LexicalEditor,
  key: NodeKey,
  next: TableWidths
): void {
  if (!editor.isEditable()) return;
  const { widths } = next;
  if (widths) {
    const columns = editor.getEditorState().read(() => {
      const table = $tableOf(key);
      return table && $readGrid(table).size[1];
    });
    if (columns === null) return;
    if (widths.length !== columns || !widths.every((width) => width > 0))
      throw new RangeError(
        `A table of ${columns} columns needs as many widths`
      );
  }
  editor.update(
    () => {
      const table = $tableOf(key);
      if (table) $writeTableWidths(table, next);
    },
    {
      discrete: true,
      tag: [
        HISTORY_PUSH_TAG,
        SKIP_DOM_SELECTION_TAG,
        SKIP_SCROLL_INTO_VIEW_TAG,
      ],
    }
  );
}

/** Lets the styles tell saved widths from columns that follow their text. */
export function $renderTableWidths(table: TableNode, element: HTMLElement) {
  const target =
    element instanceof HTMLTableElement
      ? element
      : element.querySelector('table');
  target?.toggleAttribute(
    'data-table-widths',
    table.getColWidths() !== undefined
  );
}
