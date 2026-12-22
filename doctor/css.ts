/** Offsets are into the original text, so an edit can leave the rest alone. */
type Span = { start: number; end: number };
export type Declaration = Span & { name: string; value: string };
export type Rule = Span & {
  /** A selector, or an at-rule with its condition. */
  prelude: string;
  /** Preludes of the blocks around this one, outermost first. */
  parents: string[];
  declarations: Declaration[];
};
export type CssImport = Span & {
  path: string;
  /** What follows the path, such as `layer(base)` or `prefix(tw)`. */
  options: string;
};
/** An at-rule without a block, such as `@tailwind base;`. */
export type Statement = Span & { text: string };
export type Stylesheet = {
  imports: CssImport[];
  statements: Statement[];
  rules: Rule[];
};

/** Blank out comments, keeping every offset and line. */
function withoutComments(css: string) {
  return css.replace(
    /("(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*')|\/\*[\s\S]*?(?:\*\/|$)/g,
    (match, text) => text ?? match.replace(/[^\n]/g, ' ')
  );
}

/** The next `;`, `{` or `}` that is not inside a string or parentheses. */
function nextBreak(css: string, from: number) {
  let depth = 0;
  for (let index = from; index < css.length; index++) {
    const character = css[index];
    if (character === '\\') index++;
    else if (character === '"' || character === "'") {
      let end = index + 1;
      while (end < css.length && css[end] !== character && css[end] !== '\n')
        end += css[end] === '\\' ? 2 : 1;
      index = end;
    } else if (character === '(') depth++;
    else if (character === ')') depth = Math.max(0, depth - 1);
    else if (!depth && (character === ';' || character === '{')) return index;
    else if (character === '}') return index;
  }
  return css.length;
}

export function parseCss(source: string): Stylesheet {
  const css = withoutComments(source);
  const sheet: Stylesheet = { imports: [], statements: [], rules: [] };
  const open: Rule[] = [];
  let index = 0;
  while (index < css.length) {
    const start = index + (css.slice(index).match(/^\s*/)?.[0].length ?? 0);
    const end = nextBreak(css, start);
    const text = css.slice(start, end).trim();
    const mark = css[end];
    if (mark === '{') {
      const rule: Rule = {
        start,
        end: css.length,
        prelude: text.replace(/\s+/g, ' '),
        parents: open.map(({ prelude }) => prelude),
        declarations: [],
      };
      sheet.rules.push(rule);
      open.push(rule);
    } else {
      if (text) addStatement(sheet, open.at(-1), text, start, end, mark);
      if (mark === '}') {
        const rule = open.pop();
        if (rule) rule.end = end + 1;
      }
    }
    index = end + 1;
  }
  return sheet;
}

function addStatement(
  sheet: Stylesheet,
  rule: Rule | undefined,
  text: string,
  start: number,
  stop: number,
  mark: string | undefined
) {
  const end = mark === ';' ? stop + 1 : start + text.length;
  const found = text.match(
    /^@import\s+(?:url\(\s*)?(["']?)([^"')\s]+)\1\s*\)?\s*([\s\S]*)$/
  );
  if (found && !rule)
    sheet.imports.push({
      start,
      end,
      path: found[2] ?? '',
      options: found[3] ?? '',
    });
  else if (text.startsWith('@')) sheet.statements.push({ start, end, text });
  else if (rule) {
    const colon = text.indexOf(':');
    if (colon < 0) return;
    rule.declarations.push({
      start,
      end,
      name: text.slice(0, colon).trim(),
      value: text
        .slice(colon + 1)
        .trim()
        .replace(/\s+/g, ' '),
    });
  }
}

/** One-based, as editors count. */
export function lineAt(source: string, offset: number) {
  return source.slice(0, offset).split('\n').length;
}

/** Remove whole lines where nothing else is left on them. */
export function withoutSpans(source: string, spans: readonly Span[]) {
  let text = source;
  for (const { start, end } of [...spans].sort((a, b) => b.start - a.start)) {
    const from = text.lastIndexOf('\n', start - 1) + 1;
    const newline = text.indexOf('\n', end);
    const to = newline < 0 ? text.length : newline + 1;
    const alone = !(text.slice(from, start) + text.slice(end, to)).trim();
    text = alone
      ? text.slice(0, from) + text.slice(to)
      : text.slice(0, start) + text.slice(end);
  }
  return text;
}
