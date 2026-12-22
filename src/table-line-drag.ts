import { $isTableNode } from '@lexical/table';
import { $getNodeByKey, type LexicalEditor } from 'lexical';

import { createAutoScroll } from './auto-scroll.ts';
import { $selectLines } from './table-area.ts';
import { edgesOf, placeIn } from './table-boxes.ts';
import { tableElements } from './table-elements.ts';
import { createLineGhost } from './table-ghost.ts';
import { $readGrid, type Axis } from './table-grid.ts';
import { type LineRange, moveTargets } from './table-lines.ts';
import { createSideScroll, trackPress } from './table-press.ts';
import type { TableSpot } from './table-spot.ts';
import type { TableTracker } from './table-tracker.ts';

/** Rows or columns on their way to another place. */
export interface LineDrag {
  axis: Axis;
  range: LineRange;
  /** A copy of the cells. */
  ghost: HTMLElement;
  /** How far the table is scrolled sideways. */
  scrolled: number;
  /** Px from where the lines came from. */
  offset: number;
  /** The line they would go before. Null leaves everything as it is. */
  target: number | null;
}

/** The place nearest to the pointer, or null where nothing would change. */
export function nearestTarget(
  edges: readonly number[],
  targets: readonly number[],
  { first, last }: LineRange,
  at: number
): number | null {
  const distance = (line: number) => Math.abs(edges[line] - at);
  let best: number | null = null;
  let least = Math.min(distance(first), distance(last + 1));
  for (const target of targets) {
    // Columns scrolled under one that stays all end where the last of them does.
    if (distance(target) > least) continue;
    if (best === null && distance(target) === least) continue;
    least = distance(target);
    best = target;
  }
  return best;
}

export interface LineDragEvents {
  onChange: (drag: LineDrag | null) => void;
  onDrop: (axis: Axis, range: LineRange, target: number) => void;
}

/** Selects the lines, and finds where they can go and what they look like. */
function lift(
  editor: LexicalEditor,
  { table, boxes }: TableSpot,
  element: HTMLTableElement,
  { axis, range }: { axis: Axis; range: LineRange }
): { drag: LineDrag; targets: number[] } | null {
  let lifted: { drag: LineDrag; targets: number[] } | null = null;
  editor.update(
    () => {
      const node = $getNodeByKey(table);
      if (!$isTableNode(node)) return;
      const grid = $readGrid(node);
      const drawn = { grid, boxes };
      lifted = {
        targets: moveTargets(grid, axis, range),
        drag: {
          axis,
          range,
          ghost: createLineGhost(editor, element, drawn, axis, range),
          scrolled: element.parentElement?.scrollLeft ?? 0,
          offset: 0,
          target: null,
        },
      };
      $selectLines(node, grid, axis, range);
    },
    { discrete: true }
  );
  return lifted;
}

/** Drags whole rows or columns by their handle. */
export function dragLines(
  editor: LexicalEditor,
  container: HTMLElement,
  tracker: TableTracker,
  spot: TableSpot,
  { axis, range }: { axis: Axis; range: LineRange },
  press: PointerEvent,
  { onChange, onDrop }: LineDragEvents
): void {
  const { table, boxes, row, column } = spot;
  const elements = tableElements(editor, table);
  if (!elements) return;
  const at = ({ clientX, clientY }: { clientX: number; clientY: number }) =>
    placeIn(container, boxes.isRtl)(clientX, clientY)[axis === 0 ? 'y' : 'x'];
  const from = at(press);
  let drag: LineDrag | null = null;
  let targets: number[] = [];
  let pointer = { clientX: press.clientX, clientY: press.clientY };
  let release: ReturnType<TableTracker['hold']> | null = null;

  const update = () => {
    if (!drag) return;
    const edges = edgesOf(tracker.read()?.boxes ?? boxes, axis);
    const place = at(pointer);
    drag = {
      ...drag,
      offset: place - from,
      target: nearestTarget(edges, targets, range, place),
    };
    onChange(drag);
  };
  const onScroll = () => {
    tracker.refresh();
    update();
  };
  const down = createAutoScroll(container, onScroll);
  const sideways = createSideScroll(elements.wrapper, onScroll);

  trackPress(press, {
    onStart() {
      release = tracker.hold({ table, row, column, edge: null });
      tracker.setDragging('move');
      const lifted = lift(editor, spot, elements.table, { axis, range });
      drag = lifted?.drag ?? null;
      targets = lifted?.targets ?? [];
    },
    onMove(event) {
      pointer = event;
      if (axis === 0) down.move(event.clientY);
      else sideways.move(event.clientX);
      update();
    },
    onEnd(done, event) {
      down.stop();
      sideways.stop();
      const target = drag?.target ?? null;
      drag = null;
      onChange(null);
      tracker.setDragging(null);
      if (done && target !== null) onDrop(axis, range, target);
      release?.(event ?? undefined);
    },
  });
}
