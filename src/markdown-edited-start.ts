interface Start {
  lead: string;
  mark: string;
  space: string;
  check: string;
  rest: string;
}

/** `> ` and spaces, then `-` or `1.`, then `[x]`. */
const start =
  /^((?:[ \t]*>)*[ \t]*)(?:([-*+]|\d{1,9}[.)])([ \t]+)(\[[ xX]\][ \t]+)?)?(.*)$/;

export function startOf(line: string): Start {
  const [, lead = '', mark = '', space = '', check = '', rest = ''] =
    start.exec(line) ?? [];
  return { lead, mark, space, check, rest };
}

const isNumber = (mark: string) => /^\d/.test(mark);

/** Two lines that can share an indent and a list mark. */
export const isSameKind = (a: Start, b: Start) =>
  a.lead === b.lead &&
  Boolean(a.mark) === Boolean(b.mark) &&
  isNumber(a.mark) === isNumber(b.mark);

/** An entry added above gives a line another number, not another text. */
export function withoutNumber(line: string): string {
  const { lead, mark, space, check, rest } = startOf(line);
  return isNumber(mark) ? `${lead}#${space}${check}${rest}` : line;
}

/** Many files write `1.` for every entry, and leave the counting to the page. */
export function repeatsNumbers(lines: readonly string[]): boolean {
  const marks = lines
    .map(startOf)
    .filter(({ mark, lead }) => isNumber(mark) && !lead)
    .map(({ mark }) => mark);
  return marks.length > 1 && marks.every((mark) => mark === marks[0]);
}

/** Gives a line the indent and the list mark of a line in the file. */
export function inStyleOf(
  line: string,
  source: string,
  repeats: boolean
): string {
  const now = startOf(line);
  const file = startOf(source);
  if (Boolean(now.mark) !== Boolean(file.mark)) return line;
  const mark =
    isNumber(now.mark) && !repeats
      ? now.mark.slice(0, -1) + file.mark.slice(-1)
      : file.mark;
  const check =
    now.check && file.check
      ? now.check.trim() + file.check.slice(3)
      : now.check;
  return `${file.lead}${mark}${now.mark && file.space}${check}${now.rest}`;
}
