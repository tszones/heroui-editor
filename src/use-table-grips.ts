import type { LexicalEditor } from 'lexical';
import { type RefObject, useRef, useState } from 'react';

import { focusDocument } from './block-focus.ts';
import type { Axis } from './table-grid.ts';
import { dragLines, type LineDrag } from './table-line-drag.ts';
import { moveLines, selectLines } from './table-line-edit.ts';
import type { LineRange } from './table-lines.ts';
import type { TableSpot } from './table-spot.ts';
import type { TableTracker } from './table-tracker.ts';
import { useTableMenu } from './use-table-menu.tsx';

/** Ms after a drag in which the release still counts as a press. */
const RELEASE = 300;

const rangeOf = (spot: TableSpot, axis: Axis) =>
  spot.area && (axis === 0 ? spot.area.rows : spot.area.columns);
const lastOf = (edges: readonly number[]) => edges.length - 2;

/** Whether whole rows, or whole columns, are selected. */
export function hasWholeLines({ area, boxes }: TableSpot, axis: Axis): boolean {
  if (!area) return false;
  const { first, last } = axis === 0 ? area.columns : area.rows;
  return (
    first === 0 && last === lastOf(axis === 0 ? boxes.columns : boxes.rows)
  );
}

/** The selected lines when the pointed one is among them, or that one alone. */
export function linesAt(spot: TableSpot, axis: Axis): LineRange {
  const line = axis === 0 ? spot.row : spot.column;
  const range = hasWholeLines(spot, axis) ? rangeOf(spot, axis) : null;
  return range && line >= range.first && line <= range.last
    ? range
    : { first: line, last: line };
}

/** Whether the pointed line is one of whole lines that are selected. */
export function isLineSelected(spot: TableSpot, axis: Axis): boolean {
  const range = rangeOf(spot, axis);
  const line = axis === 0 ? spot.row : spot.column;
  return (
    range !== null &&
    hasWholeLines(spot, axis) &&
    // All cells are the table, and neither its rows nor its columns.
    !hasWholeLines(spot, axis === 0 ? 1 : 0) &&
    line >= range.first &&
    line <= range.last
  );
}

interface GripOptions {
  editor: LexicalEditor;
  tracker: TableTracker;
  containerRef: RefObject<HTMLElement | null>;
}

/** The menu, the drag and the selection behind the two handles. */
export function useTableGrips({ editor, tracker, containerRef }: GripOptions) {
  const [drag, setDrag] = useState<LineDrag | null>(null);
  const endedAt = useRef(Number.NEGATIVE_INFINITY);
  const release = useRef(() => {});
  const menu = useTableMenu(editor, () => release.current());
  const open = (spot: TableSpot, axis: Axis, button: HTMLElement | null) => {
    if (performance.now() - endedAt.current < RELEASE) return;
    const { table, row, column } = spot;
    const lines = { axis, range: linesAt(spot, axis) };
    const cell = selectLines(editor, table, axis, lines.range);
    if (!cell) return;
    release.current = tracker.hold({ table, row, column, edge: null });
    menu.open({ kind: axis === 0 ? 'row' : 'column', cell, lines }, button);
  };
  const press = (spot: TableSpot, axis: Axis, event: PointerEvent) => {
    const container = containerRef.current;
    if (!container || menu.session) return;
    const lines = { axis, range: linesAt(spot, axis) };
    dragLines(editor, container, tracker, spot, lines, event, {
      onChange(next) {
        if (!next) {
          endedAt.current = performance.now();
          // The handle had the focus and is not drawn during a drag.
          requestAnimationFrame(() => focusDocument(editor));
        }
        setDrag(next);
      },
      onDrop: (...drop) => moveLines(editor, spot.table, ...drop),
    });
  };
  return { drag, menu, open, press };
}
