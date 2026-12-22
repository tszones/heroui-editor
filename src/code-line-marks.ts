import type { CodeLineMark } from './block-style-model.ts';

/** A code block is folded once it has more lines than this. */
export const foldAfterLines = 12;

export interface CodeLineRow {
  /** Text drawn in the gutter. */
  number: string;
  sign: string;
  tone: string;
}

/** What the gutter shows for each line. Empty when nothing has to be drawn. */
export function codeLineRows(
  source: string,
  lineNumbers: boolean,
  mark?: (line: string, index: number, lines: string[]) => CodeLineMark | null
): CodeLineRow[] {
  const lines = source.split('\n');
  const rows = lines.map((line, index) => {
    const found = mark?.(line, index, lines);
    return {
      number: lineNumbers ? String(index + 1) : '',
      sign: found?.sign ?? '',
      tone: found?.tone ?? '',
    };
  });
  return rows.some(({ number, sign, tone }) => number || sign || tone)
    ? rows
    : [];
}

/** First element of every line; an empty line is its own line break. */
export function lineStarts(code: Element): Element[] {
  const starts: Element[] = [];
  let atStart = true;
  for (const child of code.children) {
    if (!(child instanceof HTMLElement) || isSlot(child)) continue;
    if (atStart) starts.push(child);
    atStart = child.tagName === 'BR';
  }
  return starts;
}

function isSlot(element: HTMLElement): boolean {
  return element.contentEditable === 'false';
}
