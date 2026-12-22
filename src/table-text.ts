/** Spreadsheets quote a cell when a line or tab inside it would end it. */
const quoted = (text: string) =>
  /[\t\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;

/** Rows of cells as text: a tab between columns and a line for each row. */
export const writeCells = (rows: readonly (readonly string[])[]): string =>
  rows.map((row) => row.map(quoted).join('\t')).join('\n');

/** The cells in text from a spreadsheet, or null when it holds just one. */
export function readCells(source: string): string[][] | null {
  const text = source.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  if (!text.includes('\t')) return null;
  const rows: string[][] = [[]];
  // Each match is one cell and what ends it.
  const cells = /(?:"((?:[^"]|"")*)"|([^\t\n]*))(\t|\n|$)/gy;
  while (cells.lastIndex <= text.length) {
    const [, inQuotes, plain = '', stop] = cells.exec(text) ?? [];
    if (stop === undefined) return null;
    rows.at(-1)?.push(inQuotes?.replaceAll('""', '"') ?? plain);
    if (stop === '') return rows;
    if (stop === '\n') rows.push([]);
  }
  return rows;
}
