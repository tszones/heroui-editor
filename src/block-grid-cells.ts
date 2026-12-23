export type Cells = readonly (readonly string[])[];

const width = (cells: Cells): number =>
  Math.max(1, ...cells.map((row) => row.length));

/** The same grid with a text in every place. Saved data can have gaps. */
export const squared = (cells: Cells): string[][] =>
  cells.map((row) =>
    Array.from({ length: width(cells) }, (_, at) => row[at] ?? '')
  );

/** Rows copied from a spreadsheet, or null for a single value. */
export function readSheet(text: string): string[][] | null {
  const lines = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n');
  const rows = lines.map((line) => line.split('\t').map((cell) => cell.trim()));
  return rows.length > 1 || rows[0].length > 1 ? rows : null;
}

/** Puts pasted rows at a place. The grid grows up to its limits. */
export function fillCells(
  cells: Cells,
  sheet: Cells,
  at: { row: number; column: number },
  limit: { rows: number; columns: number }
): string[][] {
  const next = squared(cells);
  sheet.forEach((line, y) => {
    const row = at.row + y;
    if (row >= limit.rows) return;
    next[row] ??= [];
    line.forEach((value, x) => {
      if (at.column + x < limit.columns) next[row][at.column + x] = value;
    });
  });
  return squared(next.map((row) => Array.from(row, (value) => value ?? '')));
}

export const addRow = (cells: Cells): string[][] => [
  ...squared(cells),
  Array.from({ length: width(cells) }, () => ''),
];

export const addColumn = (cells: Cells): string[][] =>
  squared(cells).map((row) => [...row, '']);

export const removeRow = (cells: Cells, at: number): string[][] =>
  squared(cells).filter((_, index) => index !== at);

export const removeColumn = (cells: Cells, at: number): string[][] =>
  squared(cells).map((row) => row.filter((_, index) => index !== at));
