import type { TableNode } from '@lexical/table';
import { $getEditor, type EditorState } from 'lexical';
import { $isUnchanged } from './document-json.ts';
import { $readGrid, type TableGrid } from './table-grid.ts';

interface Look {
  state: EditorState;
  grid: Readonly<TableGrid>;
}
const looks = new WeakMap<TableNode, Look>();

/** Text can change without a change to the cells it is in. */
const $isStill = ({ rows, cells }: Readonly<TableGrid>): boolean =>
  rows.every((row) => row && $isUnchanged(row)) &&
  cells.every(({ node }) => node && $isUnchanged(node));

/**
 * The grid of a table to look at and not to change. It is read once until the
 * cells change, however often the pointer moves, the page scrolls or someone
 * types. Not for use in updates.
 */
export function $lookAtGrid(table: TableNode): Readonly<TableGrid> {
  const state = $getEditor().getEditorState();
  const last = looks.get(table);
  const isKnown = last && (last.state === state || $isStill(last.grid));
  const grid = isKnown ? last.grid : $readGrid(table);
  looks.set(table, { state, grid });
  return grid;
}
