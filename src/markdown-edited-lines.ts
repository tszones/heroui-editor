import { editRow, isRow } from './markdown-edited-row.ts';
import {
  inStyleOf,
  isSameKind,
  repeatsNumbers,
  startOf,
  withoutNumber,
} from './markdown-edited-start.ts';
import { matchLists, originsOf, plainOf } from './markdown-match.ts';

/** A block in the file, how the editor writes that, and what it writes now. */
export interface EditedBlock {
  source: string;
  before: string;
  after: string;
}

interface Line {
  text: string;
  /** How many empty lines stand above it. */
  gap: number;
}

function linesOf(text: string): Line[] {
  const lines: Line[] = [];
  let gap = 0;
  for (const line of text.split('\n'))
    if (line.trim()) {
      lines.push({ text: line, gap });
      gap = 0;
    } else gap++;
  return lines;
}

/** The lines of a block, for a comparison. */
export const linesIn = (text: string): string[] =>
  linesOf(text).map((line) => withoutNumber(plainOf(line.text)));

/** HTML is text to the editor, which writes `<` so that it stays text. */
export const restoreTags = (text: string, source: string): string =>
  text.replace(/&#60;(\/?[a-z][\w-]*|!--)/gi, (written, tag) =>
    source.includes(`<${tag}`) ? `<${tag}` : written
  );

/**
 * A link, a tag, a mark such as `**`, a space, or a word. Chinese and Japanese
 * put no spaces between words, but do have signs between phrases.
 */
const parts =
  /!?\[(?:[^[\]\\]|\\.)*\](?:\((?:[^()\s]|\([^()\s]*\))*(?:\s+"(?:[^"\\]|\\.)*")?\)|\[[^\]]*\])?|(?:<|&#60;)[^<>]*>|(?:\\?[*_])+|\s+|[，。、；：！？（）「」]|[^\s[\]<&*_\\，。、；：！？（）「」]+|[\s\S]/g;

/** Keeps the words of a line that are still there, as the file has them. */
function editWords(source: string, before: string, after: string): string {
  const [file, was, now] = [source, before, after].map(
    (line) => line.match(parts) ?? []
  );
  if (file.length !== was.length) return after;
  return matchLists(was, now)
    .map((from, index) => (from < 0 ? now[index] : file[from]))
    .join('');
}

/** The closest line of the file that a new one can look like. */
function modelFor(text: string, was: readonly Line[], near: number): number {
  const now = startOf(text);
  let best = -1;
  for (const [index, line] of was.entries())
    if (
      isSameKind(startOf(line.text), now) &&
      isRow(line.text) === isRow(text) &&
      !/^[\s|:-]+$/.test(line.text) &&
      (best < 0 || Math.abs(index - near) <= Math.abs(best - near))
    )
      best = index;
  return best;
}

/**
 * Writes a changed block and leaves the lines nobody touched as the file has
 * them. Null when its lines cannot be told apart, as after `Title` over `===`.
 */
export function editBlock(
  { source, before, after }: EditedBlock,
  keepsWords: boolean
): string | null {
  const [file, was, now] = [source, before, after].map(linesOf);
  if (file.length !== was.length || now.length === 0) return null;
  const origins = originsOf(linesIn(before), linesIn(after));
  const repeats = repeatsNumbers(file.map(({ text }) => text));
  let near = 0;
  const write = ({ text, gap }: Line, index: number): Line => {
    const { from, isSame } = origins[index];
    if (from < 0) {
      const like = modelFor(text, was, near);
      if (like < 0) return { text, gap };
      const spaced = startOf(text).mark ? file[like || 1]?.gap : 0;
      const style = file[like].text;
      return {
        text: isRow(text)
          ? editRow(style, null, text)
          : inStyleOf(text, style, repeats),
        gap: gap || spaced || 0,
      };
    }
    near = from;
    const kept = file[from].text;
    const isFirst = from === 0 && index > 0 && startOf(text).mark;
    const space = isFirst ? (file[1]?.gap ?? gap) : file[from].gap;
    const above = gap === was[from].gap ? space : gap;
    if (plainOf(text) === plainOf(was[from].text))
      return { text: kept, gap: above };
    if (isRow(text))
      return { text: editRow(kept, was[from].text, text), gap: above };
    if (isSame && repeats) return { text: kept, gap: above };
    const isAlike = isSameKind(startOf(was[from].text), startOf(text));
    const styled = isAlike ? inStyleOf(text, kept, repeats) : text;
    const { rest } = startOf(kept);
    const words = editWords(
      rest,
      startOf(was[from].text).rest,
      startOf(styled).rest
    );
    const head = styled.slice(0, styled.length - startOf(styled).rest.length);
    return { text: keepsWords ? head + words : styled, gap: above };
  };
  return now
    .map(write)
    .map(({ text, gap }, index) => (index ? '\n'.repeat(gap) : '') + text)
    .join('\n');
}
