import type { LexicalEditor } from 'lexical';

import { extentOf, type TableBoxes } from './table-boxes.ts';
import { type Axis, end, type TableGrid } from './table-grid.ts';
import type { LineRange } from './table-lines.ts';
import { editorTheme } from './theme.ts';

const selected = String(editorTheme.tableCellSelected).split(' ');

/** A cell keeps its size once it stands alone. */
function copyCell(cell: HTMLElement): HTMLElement {
  const copy = cell.cloneNode(true) as HTMLElement;
  const { width, height } = cell.getBoundingClientRect();
  copy.style.cssText += `;box-sizing:border-box;width:${width}px;height:${height}px;min-width:0;max-width:none`;
  for (const name of selected) copy.classList.remove(name);
  for (const element of copy.querySelectorAll('[id]'))
    element.removeAttribute('id');
  return copy;
}

/**
 * A copy of the rows or columns that are dragged, as a table of its own. The
 * real cells stay in the document, so the caret and the text are not touched.
 */
export function createLineGhost(
  editor: LexicalEditor,
  source: HTMLTableElement,
  { grid, boxes }: { grid: TableGrid; boxes: TableBoxes },
  axis: Axis,
  range: LineRange
): HTMLElement {
  const ghost = source.cloneNode(false) as HTMLTableElement;
  ghost.removeAttribute('data-table-widths');
  ghost.setAttribute('aria-hidden', 'true');
  const { from, to } = extentOf(axis === 0 ? boxes.rows : boxes.columns, range);
  const other = axis === 0 ? boxes.columns : boxes.rows;
  const [width, height] =
    axis === 0
      ? [other[other.length - 1] - other[0], to - from]
      : [to - from, other[other.length - 1] - other[0]];
  ghost.style.cssText += `;width:${width}px;height:${height}px;table-layout:auto`;
  const inside = grid.cells
    .filter(
      (cell) =>
        cell.start[axis] >= range.first && end(cell, axis) <= range.last + 1
    )
    .sort((a, b) => a.start[0] - b.start[0] || a.start[1] - b.start[1]);
  let row: HTMLTableRowElement | null = null;
  let line = -1;
  for (const { node, start } of inside) {
    const element = node && editor.getElementByKey(node.getKey());
    if (!element) continue;
    if (!row || line !== start[0]) {
      row = ghost.insertRow();
      line = start[0];
    }
    row.appendChild(copyCell(element));
  }
  return ghost;
}
