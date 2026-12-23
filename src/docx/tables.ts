import { safeColor } from '../migrate/style.ts';
import { type TableCell, table } from '../migrate/table.ts';
import type { JsonNode } from '../migrate/types.ts';
import { readBox } from './boxes.ts';
import type { DocxContext } from './context.ts';
import { DocxError } from './errors.ts';
import { child, childrenOf, flagOf, valueOf, type XmlElement } from './xml.ts';

/** Twentieths of a point in a CSS pixel. */
const twipsPerPixel = 15;

interface Place {
  context: DocxContext;
  at: string;
  /** Room for the table, in px. */
  room: number;
  /** In the cell of another table. */
  isInner?: boolean;
  readCell: (cell: XmlElement, at: string, room: number) => JsonNode[];
}

/** Rows and cells can sit inside content controls and tracked changes. */
function* unwrap(
  element: XmlElement,
  name: string,
  suggest: boolean
): Generator<XmlElement> {
  for (const item of element.children) {
    if (item.name === name) yield item;
    else if (/^w:(?:sdt|sdtContent|customXml|ins)$/.test(item.name))
      yield* unwrap(item, name, suggest);
    else if (item.name === 'w:del' && suggest)
      yield* unwrap(item, name, suggest);
  }
}

function shadeOf(properties: XmlElement | undefined): string | undefined {
  const fill = child(properties, 'w:shd')?.attributes['w:fill'];
  return fill && /^[\da-f]{6}$/i.test(fill)
    ? (safeColor('#' + fill.toLowerCase()) ?? undefined)
    : undefined;
}

interface Header {
  rows: number;
  columns: number;
}

/** Which rows and columns the style of the table draws as its header. */
function headerOf(
  element: XmlElement,
  rows: XmlElement[],
  { styles }: DocxContext
): Header {
  const properties = child(element, 'w:tblPr');
  const marked = rows.findIndex(
    (row) => !flagOf(child(row, 'w:trPr'), 'w:tblHeader')
  );
  const look = child(properties, 'w:tblLook')?.attributes ?? {};
  const bits = Number.parseInt(look['w:val'] ?? '0', 16);
  const asks = (name: string, bit: number) =>
    look[name] === undefined
      ? (bits & bit) !== 0
      : /^(?:1|true|on)$/.test(look[name] ?? '');
  const parts = styles.tableParts(valueOf(properties, 'w:tblStyle'));
  const styled = asks('w:firstRow', 0x20) && parts.has('firstRow') ? 1 : 0;
  return {
    rows: rows.length > 1 ? Math.max(marked < 0 ? 0 : marked, styled) : 0,
    columns: asks('w:firstColumn', 0x80) && parts.has('firstCol') ? 1 : 0,
  };
}

interface Placed extends TableCell {
  rowSpan: number;
  blocks: JsonNode[];
}

/** Word stops at 63 columns. */
const maxColumns = 200;
/** Empty cells that may be added to rows that are too short. */
const maxMissing = 200_000;

const spanOf = (value: string | undefined) => {
  const span = Math.trunc(Number(value ?? 1));
  // A damaged file can claim billions.
  return span >= 1 && span <= maxColumns ? span : 1;
};

class GridReader {
  private readonly rows: Placed[][] = [];
  /** The cell above each column that goes on into the next row. */
  private readonly open: (Placed | undefined)[] = [];

  constructor(
    private readonly place: Place,
    private readonly widths: readonly number[],
    private readonly header: Header
  ) {}

  read(rows: readonly XmlElement[]): Placed[][] {
    rows.forEach((row, y) => {
      this.row(row, y);
    });
    return this.rows;
  }

  private row(element: XmlElement, y: number) {
    const properties = child(element, 'w:trPr');
    const cells: Placed[] = [];
    this.rows.push(cells);
    let x = 0;
    const gap = Math.min(
      maxColumns,
      Number(valueOf(properties, 'w:gridBefore')) || 0
    );
    for (; x < gap; x++) {
      this.open[x] = undefined;
      cells.push({ rowSpan: 1, blocks: [] });
    }
    for (const cell of unwrap(element, 'w:tc', this.place.context.suggest))
      x = this.cell(cell, x, y, cells);
    for (; x < this.open.length; x++) this.open[x] = undefined;
    if (cells.length) return;
    // Every cell belongs to the row above, so there is no row to show.
    this.rows.pop();
    for (const above of new Set(this.open)) if (above) above.rowSpan--;
  }

  private cell(cell: XmlElement, x: number, y: number, cells: Placed[]) {
    const properties = child(cell, 'w:tcPr');
    const colSpan = spanOf(valueOf(properties, 'w:gridSpan'));
    const merge = child(properties, 'w:vMerge');
    const goesOn = merge && merge.attributes['w:val'] !== 'restart';
    const above = this.open[x];
    if (goesOn && above) {
      above.rowSpan++;
      return x + colSpan;
    }
    const last = cells.at(-1);
    if (x >= maxColumns && last) {
      const { at, room } = this.place;
      last.blocks.push(...this.place.readCell(cell, at, room));
      return x;
    }
    // Cells merged across, the way Word 97 saved them.
    const across = child(properties, 'w:hMerge');
    if (across && across.attributes['w:val'] !== 'restart' && last) {
      last.colSpan = Number(last.colSpan ?? 1) + colSpan;
      return x + colSpan;
    }
    const at = `${this.place.at}, row ${y + 1}, cell ${cells.length + 1}`;
    const room = this.widths.slice(x, x + colSpan).reduce((a, b) => a + b, 0);
    const vertical = valueOf(properties, 'w:vAlign');
    const isRow = y < this.header.rows;
    const isColumn = x < this.header.columns;
    const placed: Placed = {
      colSpan,
      rowSpan: 1,
      header: isRow ? (isColumn ? 'both' : 'row') : isColumn ? 'column' : null,
      background: shadeOf(properties),
      ...(vertical === 'center'
        ? { verticalAlign: 'middle' as const }
        : vertical === 'bottom'
          ? { verticalAlign: 'bottom' as const }
          : {}),
      blocks: this.place.readCell(cell, at, Math.max(0, room - 16)),
    };
    cells.push(placed);
    for (let column = x; column < x + colSpan; column++)
      this.open[column] = column === x && merge ? placed : undefined;
    return x + colSpan;
  }
}

/** Columns of the same width share the page, whatever its width is. */
const areEven = (widths: readonly number[]) =>
  Math.max(...widths) - Math.min(...widths) <= Math.max(...widths) * 0.05;

function gridWidths(element: XmlElement): number[] {
  return childrenOf(child(element, 'w:tblGrid'), 'w:gridCol')
    .slice(0, maxColumns)
    .map(({ attributes }) =>
      Math.max(
        0,
        Math.round(Number(attributes['w:w'] ?? 0) / twipsPerPixel) || 0
      )
    );
}

/** One wide row makes every other row as wide. */
function countMissing(grid: readonly Placed[][], { missing }: DocxContext) {
  let widest = 0;
  let covered = 0;
  for (const row of grid) {
    let width = 0;
    for (const { colSpan, rowSpan } of row) {
      width += Number(colSpan ?? 1);
      covered += Number(colSpan ?? 1) * rowSpan;
    }
    widest = Math.max(widest, width);
  }
  missing.cells += Math.max(0, widest * grid.length - covered);
  if (missing.cells > maxMissing) throw new DocxError('too-large');
}

function isRemoved(row: XmlElement, { suggest }: DocxContext) {
  return !suggest && Boolean(child(child(row, 'w:trPr'), 'w:del'));
}

/** Nothing when every row of it was deleted. */
export function readTable(element: XmlElement, place: Place): JsonNode[] {
  const { context, at, room } = place;
  const all = [...unwrap(element, 'w:tr', context.suggest)];
  const rows = all.filter((row) => !isRemoved(row, context));
  if (!rows.length) return [];
  const widths = gridWidths(element);
  const total = widths.reduce((sum, width) => sum + width, 0);
  const grid = new GridReader(
    place,
    total ? widths : [],
    headerOf(element, rows, context)
  ).read(rows);
  countMissing(grid, context);
  const [only] = grid.length === 1 && grid[0].length === 1 ? grid[0] : [];
  const [cell] = only ? unwrap(rows[0], 'w:tc', context.suggest) : [];
  const box =
    only && cell && !place.isInner
      ? readBox(element, cell, only.blocks, shadeOf(child(cell, 'w:tcPr')))
      : null;
  if (box) return box;
  // Cells that go past their row only happen in damaged files.
  const isEven = !widths.length || areEven(widths);
  const fills = !total || total > room * 0.9;
  const node = table(grid, at, context, {
    ...(isEven && fills ? {} : { widths }),
  });
  return total && !fills
    ? [{ ...node, $: { blockOptions: { fitContent: true } } }]
    : [node];
}
