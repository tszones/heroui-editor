import { cellColumns } from './table-html.ts';

/** Office measures in points and inches, spreadsheets on the web in px. */
const units: Record<string, number> = {
  px: 1,
  pt: 4 / 3,
  pc: 16,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
};

/** A fixed width in px, or 0. Percentages mean nothing without their page. */
function readWidth(element: HTMLElement): number {
  const [, value, unit] =
    /^([\d.]+)([a-z]{2})$/.exec(element.style.width) ?? [];
  if (unit in units) return Number(value) * units[unit];
  const written = element.getAttribute('width') ?? '';
  return /^[\d.]+(?:px)?$/.test(written) ? Number.parseFloat(written) : 0;
}

/** The width of every column, from its own element or from its cells. */
function readWidths(table: HTMLTableElement): number[] | null {
  const written = Array.from(table.children)
    .filter(({ tagName }) => tagName === 'COLGROUP')
    .flatMap((group) => (group.children.length ? [...group.children] : [group]))
    .flatMap((column) => {
      const { span } = column as HTMLTableColElement;
      const width = readWidth(column as HTMLElement);
      return Array.from({ length: span }, () => width);
    });
  const widths: number[] = [];
  for (const [cell, column] of cellColumns(table))
    for (let at = column; at < column + cell.colSpan; at++)
      widths[at] ||=
        written[at] || (cell.colSpan === 1 ? readWidth(cell) : 0) || 0;
  return widths.length > 0 && widths.every((width) => width > 0)
    ? widths
    : null;
}

/**
 * Writes the widths the one way Lexical reads them. The widths of cells would
 * stay behind when a column moves.
 */
export function normalizeWidths(table: HTMLTableElement): void {
  const widths = readWidths(table);
  if (!widths) return;
  for (const group of table.querySelectorAll(':scope > colgroup'))
    group.remove();
  const group = table.ownerDocument.createElement('colgroup');
  for (const width of widths) {
    const column = table.ownerDocument.createElement('col');
    column.style.width = `${Math.round(width * 100) / 100}px`;
    group.appendChild(column);
  }
  table.insertBefore(group, table.caption?.nextSibling ?? table.firstChild);
  for (const row of table.rows)
    for (const cell of row.cells) cell.style.removeProperty('width');
}
