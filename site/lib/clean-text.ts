type Pair = readonly [open: string, close: string];

/** Characters that stand for something until the Markdown is written. */
export interface Marks {
  break: string;
  table: string;
  ins: Pair;
  sub: Pair;
  sup: Pair;
  mark: Pair;
}

/**
 * Rare punctuation that is not in the document. It has to be punctuation, so
 * that the exporter places `**` beside it as it would beside a tag.
 */
export function pickMarks(document: string): Marks {
  const free: string[] = [];
  for (let code = 0xa8_74; free.length < 10; code += 1) {
    const sign = String.fromCharCode(code);
    if (/\p{Po}/u.test(sign) && !document.includes(sign)) free.push(sign);
  }
  return {
    break: free[0],
    table: free[1],
    ins: [free[2], free[3]],
    sub: [free[4], free[5]],
    sup: [free[6], free[7]],
    mark: [free[8], free[9]],
  };
}

const listItem = /^(\s*)(?:[-*+]|\d+[.)])\s+/;

/** Ends each broken line with `\`, and starts a paragraph after two of them. */
function writeBreaks(lines: string[], sign: string): string[] {
  const out: string[] = [];
  let indent = '';
  let wasBroken = false;
  for (const line of lines) {
    const quote = /^(?:> ?)+/.exec(line)?.[0] ?? '';
    const isBroken = line.endsWith(sign);
    const content = isBroken ? line.slice(0, -sign.length) : line;
    if (!wasBroken) indent = '';
    if (wasBroken && !content.slice(quote.length).trim()) {
      const last = out.length - 1;
      out[last] = out[last].replace(/\\$/, '');
      if (out[last].trim() !== quote.trim()) out.push(quote.trimEnd());
    } else {
      const full = indent + content;
      out.push(isBroken ? `${full.trimEnd()}\\` : full);
    }
    const item = !wasBroken && listItem.exec(content)?.[0];
    if (item) indent = ' '.repeat(item.length);
    wasBroken = isBroken;
  }
  return out;
}

/** `&#60;` is safe everywhere, but `\<` is what a person would write. */
function plainEscapes(text: string): string {
  return text
    .replace(/&#(\d+);/g, (entity, code: string, at: number) => {
      const sign = String.fromCharCode(Number(code));
      if (sign === '=' && text.slice(0, at).trim()) return sign;
      return /[!-/:-@[-`{-~]/.test(sign) ? `\\${sign}` : entity;
    })
    .replace(/(?<!\]\(|\[|["<])\bhttps?:\/\/[^\s<>()|]+/g, (address) =>
      address.replace(/\\([_~])/g, '$1')
    );
}

/** Runs on everything but code, where each character stands for itself. */
function outsideCode(lines: string[], change: (text: string) => string) {
  let fence = '';
  return lines.map((line) => {
    const sign = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)?(`{3,}|~{3,})/.exec(
      line
    )?.[1];
    if (
      sign &&
      (!fence || (sign[0] === fence[0] && sign.length >= fence.length))
    )
      fence = fence ? '' : sign;
    else if (!fence)
      return line
        .split(/((?<!\\|`)(`+)(?!`).*?[^`]\2(?!`))/)
        .filter((_, index) => index % 3 !== 2)
        .map((part, index) => (index % 2 ? part : change(part)))
        .join('');
    return line;
  });
}

export function finishMarkdown(
  markdown: string,
  marks: Marks,
  tables: readonly string[]
): string {
  const lines = writeBreaks(markdown.split('\n'), marks.break);
  let text = outsideCode(lines, plainEscapes).join('\n').trim();
  for (const tag of ['ins', 'sub', 'sup', 'mark'] as const) {
    const [open, close] = marks[tag];
    text = text
      .replaceAll(close + open, '')
      .replaceAll(open, `<${tag}>`)
      .replaceAll(close, `</${tag}>`);
  }
  let table = 0;
  // An empty line would end the HTML.
  text = text.replaceAll(marks.table, () =>
    (tables[table++] ?? '').replace(/\n\s*\n/g, '\n')
  );
  return text && `${text}\n`;
}
