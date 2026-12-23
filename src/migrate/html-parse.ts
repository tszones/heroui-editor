/** A piece of inline HTML: words, or a tag with its attributes. */
export type HtmlToken =
  | { kind: 'text'; text: string; raw: string }
  | { kind: 'open'; tag: string; attrs: Record<string, string>; raw: string }
  | { kind: 'close'; tag: string };

const names: Record<string, string> = {
  amp: '&',
  apos: "'",
  bull: '•',
  copy: '©',
  gt: '>',
  hellip: '…',
  laquo: '«',
  ldquo: '“',
  lsquo: '‘',
  lt: '<',
  mdash: '—',
  middot: '·',
  nbsp: '\u00a0',
  ndash: '–',
  quot: '"',
  raquo: '»',
  rdquo: '”',
  reg: '®',
  rsquo: '’',
  times: '×',
  trade: '™',
  zwnj: '\u200c',
};

/** Entities as characters. One that is not known stays as it was written. */
export const decodeEntities = (value: string) =>
  value.replace(
    /&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w+));/gi,
    (whole, decimal?: string, hex?: string, name?: string) => {
      if (name) return names[name.toLowerCase()] ?? whole;
      const code = decimal ? Number(decimal) : Number.parseInt(hex ?? '', 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
  );

function attributes(source: string) {
  const attrs: Record<string, string> = {};
  const each = /([^\s"'=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g;
  for (const [, name, double, single, bare] of source.matchAll(each))
    attrs[name.toLowerCase()] = decodeEntities(double ?? single ?? bare ?? '');
  return attrs;
}

/**
 * Splits inline HTML without a DOM, so it also works on a server. It only
 * reads: nothing here ever becomes HTML again.
 */
export function readTokens(html: string): HtmlToken[] {
  const tokens: HtmlToken[] = [];
  const tag =
    /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:\s+(?:"[^"]*"|'[^']*'|[^"'>])*)?\/?)>/gi;
  let end = 0;
  const words = (to: number) => {
    const source = html.slice(end, to);
    if (!source) return;
    const text = decodeEntities(source.replace(/[\t\n\r ]+/g, ' '));
    tokens.push({ kind: 'text', text, raw: decodeEntities(source) });
  };
  for (const match of html.matchAll(tag)) {
    words(match.index);
    end = match.index + match[0].length;
    const name = match[2]?.toLowerCase();
    if (!name) continue;
    if (match[1]) tokens.push({ kind: 'close', tag: name });
    else
      tokens.push({
        kind: 'open',
        tag: name,
        attrs: attributes(match[3]),
        raw: match[0],
      });
  }
  words(html.length);
  return tokens;
}

/** Names and values of a style attribute. */
export function readStyle(value = ''): Record<string, string> {
  const style: Record<string, string> = {};
  for (const [, name, setting] of value.matchAll(/([\w-]+)\s*:\s*([^;]+)/g))
    style[name.toLowerCase()] = setting.trim();
  return style;
}
