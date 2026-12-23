import { $isTableNode } from '@lexical/table';
import { $getNodeByKey, type LexicalEditor, type NodeKey } from 'lexical';
import { tableElements } from './table-elements.ts';
import { $readGrid } from './table-grid.ts';
import type { LineRange } from './table-lines.ts';
import { trackPress } from './table-press.ts';
import type { TableSpot } from './table-spot.ts';
import type { TableTracker } from './table-tracker.ts';
import {
  $readTableWidths,
  evenWidths,
  fitColumn,
  minColumnWidth,
  resizeColumn,
  setTableWidths,
  type TableWidths,
  wholeWidths,
} from './table-widths.ts';
import {
  pageWidth,
  previewWidths,
  readColumnWidths,
  readContentWidths,
} from './table-widths-dom.ts';

/** Px around the page width that pull the end of a table onto it. */
const SNAP = 6;

const total = (widths: readonly number[]) =>
  widths.reduce((sum, width) => sum + width, 0);

const readFit = (editor: LexicalEditor, key: NodeKey) =>
  editor.getEditorState().read(() => {
    const table = $getNodeByKey(key);
    return $isTableNode(table) && $readTableWidths(table).fit;
  });

/** The new widths, and whether the table still fills the page. */
function moveEdge(
  widths: readonly number[],
  column: number,
  delta: number,
  { room, fit }: { room: number; fit: boolean }
): TableWidths {
  if (column < widths.length - 1)
    return {
      widths: resizeColumn(widths, column, delta, fit ? null : room),
      fit,
    };
  const rest = room - total(widths);
  const isFull = Math.abs(delta - rest) <= SNAP;
  const next = resizeColumn(widths, column, isFull ? rest : delta, null);
  return { widths: next, fit: total(next) < room - 0.5 || (fit && !isFull) };
}

/** Drags the end of a column. The widths are saved once, on release. */
export function dragColumnEdge(
  editor: LexicalEditor,
  tracker: TableTracker,
  { table, boxes, row }: TableSpot,
  column: number,
  press: PointerEvent
): void {
  const elements = tableElements(editor, table);
  if (!elements) return;
  const { wrapper } = elements;
  const widths = readColumnWidths(editor, elements);
  const size = { room: pageWidth(elements), fit: readFit(editor, table) };
  const direction = boxes.isRtl ? -1 : 1;
  const scrolled = wrapper.scrollLeft;
  let next: TableWidths = { widths, fit: size.fit };
  let preview: ReturnType<typeof previewWidths> | null = null;
  let release: ReturnType<TableTracker['hold']> | null = null;
  trackPress(press, {
    onStart() {
      preview = previewWidths(elements);
      release = tracker.hold({ table, row, column, edge: column });
      tracker.setDragging('resize');
    },
    onMove({ clientX }) {
      const moved = clientX - press.clientX + wrapper.scrollLeft - scrolled;
      next = moveEdge(widths, column, moved * direction, size);
      preview?.show(next.widths ?? widths, next.fit);
      tracker.refresh();
    },
    onEnd(done, pointer) {
      tracker.setDragging(null);
      release?.(pointer ?? undefined);
      if (done) preview?.keep(() => saveWidths(editor, table, next));
      else preview?.restore();
    },
  });
}

/** Whether the widths were saved. */
function saveWidths(
  editor: LexicalEditor,
  key: NodeKey,
  next: TableWidths
): boolean {
  if (!editor.isEditable()) return false;
  const widths = next.widths && wholeWidths(next.widths);
  const columns = editor.getEditorState().read(() => {
    const table = $getNodeByKey(key);
    return $isTableNode(table) ? $readGrid(table).size[1] : 0;
  });
  // Somebody else added or removed a column meanwhile, or the table.
  if (columns === 0 || (widths && widths.length !== columns)) return false;
  setTableWidths(editor, key, { widths, fit: next.fit });
  return true;
}

/** Scrolls a wide table to the column whose end moves. */
function revealEdge(
  wrapper: HTMLElement,
  widths: readonly number[],
  column: number,
  direction: number
) {
  const end = total(widths.slice(0, column + 1));
  const start = Math.abs(wrapper.scrollLeft);
  const { clientWidth } = wrapper;
  if (end > start + clientWidth || end < start)
    wrapper.scrollLeft = direction * Math.max(0, end - clientWidth);
}

/** Moves the end of a column with keys. All steps together are one undo step. */
export function stepColumnEdge(
  editor: LexicalEditor,
  tracker: TableTracker,
  table: NodeKey,
  column: number
) {
  const elements = tableElements(editor, table);
  if (!elements) return null;
  const widths = readColumnWidths(editor, elements);
  const size = { room: pageWidth(elements), fit: readFit(editor, table) };
  const preview = previewWidths(elements);
  const release = tracker.hold({
    table,
    row: tracker.read()?.row ?? 0,
    column,
    edge: column,
  });
  // Lexical answers new elements by placing the caret, which takes the focus.
  // So they come before the handle has it.
  preview.show(widths, size.fit);
  let next: TableWidths = { widths, fit: size.fit };
  let moved = 0;
  const direction =
    getComputedStyle(elements.wrapper).direction === 'rtl' ? -1 : 1;
  return {
    onStep(delta: number) {
      moved = Math.max(moved + delta, minColumnWidth - widths[column]);
      next = moveEdge(widths, column, moved, size);
      preview.show(next.widths ?? widths, next.fit);
      revealEdge(elements.wrapper, next.widths ?? widths, column, direction);
      tracker.refresh();
    },
    onEnd(keep: boolean) {
      release();
      if (keep && moved !== 0)
        preview.keep(() => saveWidths(editor, table, next));
      else preview.restore();
    },
  };
}

/** Changes widths from a double click or the menu. Null means all columns. */
export function changeWidths(
  editor: LexicalEditor,
  table: NodeKey,
  change: 'fit' | 'even',
  range: LineRange | null
): void {
  const elements = tableElements(editor, table);
  if (!elements) return;
  const fit = readFit(editor, table);
  const room = fit ? null : pageWidth(elements);
  let widths = readColumnWidths(editor, elements);
  const { first, last } = range ?? { first: 0, last: widths.length - 1 };
  if (change === 'even') widths = evenWidths(widths, { first, last });
  else {
    const ideal = readContentWidths(editor, elements);
    for (let column = first; column <= last; column++)
      widths = fitColumn(widths, column, ideal[column], room);
  }
  saveWidths(editor, table, { widths, fit });
}
