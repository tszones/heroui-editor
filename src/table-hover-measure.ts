import type { LexicalEditor, NodeKey } from 'lexical';

const FINE_BUTTON_SIZE = 20;
const FINE_GAP = 2;
const COARSE_HIT_SIZE = 44;
const FINE_ROW_WIDTH = FINE_BUTTON_SIZE;
const FINE_ROW_HEIGHT = FINE_BUTTON_SIZE * 2 + FINE_GAP;
const FINE_COLUMN_WIDTH = FINE_BUTTON_SIZE * 2 + FINE_GAP;
const FINE_COLUMN_HEIGHT = FINE_BUTTON_SIZE;
const COARSE_ROW_WIDTH = COARSE_HIT_SIZE;
const COARSE_ROW_HEIGHT = COARSE_HIT_SIZE * 2;
const COARSE_COLUMN_WIDTH = COARSE_HIT_SIZE * 2;
const COARSE_COLUMN_HEIGHT = COARSE_HIT_SIZE;

export interface TableHoverSelection {
  cellKey: NodeKey;
  canDeleteColumn: boolean;
  rowTop: number;
  rowLeft: number;
  columnTop: number;
  columnLeft: number;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(value, Math.max(minimum, maximum)));
}

export function sameTableHoverLayout(
  left: TableHoverSelection,
  right: TableHoverSelection
): boolean {
  return (
    left.cellKey === right.cellKey &&
    left.canDeleteColumn === right.canDeleteColumn &&
    left.rowTop === right.rowTop &&
    left.rowLeft === right.rowLeft &&
    left.columnTop === right.columnTop &&
    left.columnLeft === right.columnLeft
  );
}

/**
 * Viewport coordinates for the fixed overlay rails, so they can sit outside
 * the editor frame in the page gutter without adding horizontal overflow.
 */
export function measureTableCell(
  editor: LexicalEditor,
  container: HTMLElement,
  cellKey: NodeKey
): TableHoverSelection | null {
  const root = editor.getRootElement();
  const element = editor.getElementByKey(cellKey);
  if (!root || !element) return null;
  const cell = element.closest('td, th');
  if (!(cell instanceof HTMLElement) || !root.contains(cell)) return null;
  const row = cell.closest('tr');
  const table = cell.closest('table');
  if (
    !(row instanceof HTMLElement) ||
    !(table instanceof HTMLElement) ||
    !container.contains(cell)
  ) {
    return null;
  }
  const cellRect = cell.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  const tableRect = table.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  if (
    cellRect.width <= 0 ||
    cellRect.height <= 0 ||
    cellRect.bottom <= containerRect.top + 1 ||
    cellRect.top >= containerRect.bottom - 1 ||
    cellRect.right <= containerRect.left + 1 ||
    cellRect.left >= containerRect.right - 1
  ) {
    return null;
  }
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  if (viewportWidth <= 0 || viewportHeight <= 0) return null;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const rowWidth = coarse ? COARSE_ROW_WIDTH : FINE_ROW_WIDTH;
  const rowHeight = coarse ? COARSE_ROW_HEIGHT : FINE_ROW_HEIGHT;
  const columnWidth = coarse ? COARSE_COLUMN_WIDTH : FINE_COLUMN_WIDTH;
  const columnHeight = coarse ? COARSE_COLUMN_HEIGHT : FINE_COLUMN_HEIGHT;

  const rowCenter = rowRect.top + rowRect.height / 2;
  const rowTop = clamp(
    rowCenter - rowHeight / 2,
    8,
    viewportHeight - rowHeight - 8
  );
  const rowLeft = Math.max(
    4,
    Math.min(tableRect.right + 6, viewportWidth - rowWidth - (coarse ? 0 : 2))
  );

  const columnTop = Math.max(
    4,
    tableRect.top - columnHeight - (coarse ? 2 : 4)
  );
  const cellCenter = cellRect.left + cellRect.width / 2;
  const columnLeft = clamp(
    cellCenter - columnWidth / 2,
    8,
    viewportWidth - columnWidth - 8
  );
  const columnCount = table.querySelector('tr')?.cells.length ?? 0;
  return {
    cellKey,
    canDeleteColumn: columnCount > 1,
    rowTop,
    rowLeft,
    columnTop,
    columnLeft,
  };
}
