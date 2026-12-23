import { type MarkdownFile, withoutEnd } from './markdown-edited-file.ts';

/** A block to write, and the pieces of the file it comes from. */
export interface Entry {
  pieces: readonly number[];
  /** Places of the first and the last piece, or -1. */
  first: number;
  last: number;
  text: string;
  isKept: boolean;
}

const hasEmptyLine = (gap: string) => /(?:\r\n|\r|\n)[ \t]*[\r\n]/.test(gap);

/** Joins the blocks with the empty lines and address lines of the file. */
export function joinEntries(
  entries: readonly Entry[],
  file: MarkdownFile,
  isSafe: boolean
): string {
  const { gaps, end, pieces, lines } = file;
  const last = pieces.length;
  const empty = end + end;
  const left = new Set(
    gaps.flatMap((gap, index) =>
      index > 0 && index < last && gap.trim() ? [index] : []
    )
  );
  const between = (a: Entry, b: Entry): string => {
    const next = a.last + 1;
    const own = [next, Math.max(b.first, 0)].filter((gap) => left.has(gap));
    for (const gap of own) left.delete(gap);
    if (next && next === b.first) {
      const isTight = !hasEmptyLine(gaps[next]) && !(a.isKept && b.isKept);
      return isSafe && isTight ? empty + gaps[next].trimStart() : gaps[next];
    }
    if (own.length > 0)
      return `${empty}${[...new Set(own)].map((gap) => gaps[gap].trim()).join(end)}${empty}`;
    // What stood in between is gone.
    if (next && b.first > next) {
      const gap = [gaps[next], gaps[b.first]].find(hasEmptyLine);
      if (gap) return gap;
    }
    return empty;
  };
  let output = gaps[0];
  if (last === 0 && entries.length > 0 && output.trim()) output += end;
  for (const [index, entry] of entries.entries())
    output += (index ? between(entries[index - 1], entry) : '') + entry.text;
  const written = new Set(entries.flatMap(({ pieces }) => pieces));
  const asides = [
    ...[...left].map((gap) => gaps[gap].trim()),
    ...pieces.flatMap(({ asides }, index) =>
      written.has(index) ? [] : asides.map((line) => withoutEnd(lines[line]))
    ),
  ];
  if (asides.length > 0) output += empty + asides.join(end);
  return output + (last ? gaps[last] : entries.length > 0 ? end : '');
}
