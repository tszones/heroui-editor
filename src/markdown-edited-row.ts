const wide =
  /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|\p{Extended_Pictographic}/gu;

/** Columns are lined up by eye, where a Chinese character takes two places. */
const widthOf = (text: string) => text.length + (text.match(wide)?.length ?? 0);

/** Puts text in the place of a cell, with its spaces, as wide as it was. */
function fillCell(text: string, cell: string): string {
  const filled = (/^\s+(?=\S)|^\s(?=\s*$)/.exec(cell)?.[0] ?? '') + text;
  const spaces = Math.max(
    /\s$/.test(cell) ? 1 : 0,
    widthOf(cell) - widthOf(filled)
  );
  return filled + ' '.repeat(spaces);
}

export const isRow = (line: string) => /^\s*\|/.test(line);

/**
 * A table row with new text in some cells. `before` is what the editor writes
 * for the row of the file, or null when the whole row is new.
 */
export function editRow(
  source: string,
  before: string | null,
  after: string
): string {
  const [file, was, now] = [source, before ?? after, after].map((row) =>
    row.trim().split(/(?<!\\)\|/)
  );
  if (file.length !== now.length || was.length !== now.length) return after;
  const cells = now.map((cell, index) => {
    if (index === 0 || index === now.length - 1) return file[index];
    const isSame = before !== null && was[index].trim() === cell.trim();
    return isSame ? file[index] : fillCell(cell.trim(), file[index]);
  });
  return (/^\s*/.exec(source)?.[0] ?? '') + cells.join('|');
}
