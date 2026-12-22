/** Minimal CSS scanner for HeroUI Design System Web CSS exports. */

export interface CssNode {
  kind: 'rule' | 'at' | 'statement';
  prelude: string;
  body?: string;
  raw: string;
}

export interface Declaration {
  property: string;
  value: string;
}

export function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function skipQuoted(css: string, start: number, quote: string): number {
  let i = start + 1;
  while (i < css.length) {
    const ch = css.charAt(i);
    if (ch === '\\') {
      i += 2;
      continue;
    }
    i += 1;
    if (ch === quote) return i;
  }
  return i;
}

function findStatementEnd(
  css: string,
  start: number
): { index: number; type: ';' | '{' } | null {
  let i = start;
  let quote: string | null = null;
  let paren = 0;
  while (i < css.length) {
    const ch = css.charAt(i);
    if (quote) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') paren += 1;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (paren === 0 && (ch === ';' || ch === '{')) {
      return { index: i, type: ch };
    }
    i += 1;
  }
  return null;
}

function readBlock(
  css: string,
  start: number
): { body: string; end: number } | null {
  let i = start + 1;
  let depth = 1;
  while (i < css.length && depth > 0) {
    const ch = css.charAt(i);
    if (ch === '"' || ch === "'") {
      i = skipQuoted(css, i, ch);
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    i += 1;
  }
  if (depth !== 0) return null;
  return { body: css.slice(start + 1, i - 1), end: i };
}

export function parseCssNodes(css: string): CssNode[] | null {
  const nodes: CssNode[] = [];
  let i = 0;
  while (i < css.length) {
    while (i < css.length && /\s/.test(css.charAt(i))) i += 1;
    if (i >= css.length) break;
    const start = i;
    const found = findStatementEnd(css, start);
    if (!found) {
      if (css.slice(start).trim()) return null;
      break;
    }
    if (found.type === ';') {
      const raw = css.slice(start, found.index + 1).trim();
      const prelude = raw.slice(0, -1).trim();
      nodes.push({
        kind: prelude.startsWith('@') ? 'at' : 'statement',
        prelude,
        raw,
      });
      i = found.index + 1;
      continue;
    }
    const block = readBlock(css, found.index);
    if (!block) return null;
    const prelude = css.slice(start, found.index).trim();
    nodes.push({
      kind: prelude.startsWith('@') ? 'at' : 'rule',
      prelude,
      body: block.body,
      raw: css.slice(start, block.end).trim(),
    });
    i = block.end;
  }
  return nodes;
}

export function splitTopLevel(value: string, separator: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let paren = 0;
  let bracket = 0;
  let i = 0;
  while (i < value.length) {
    const ch = value.charAt(i);
    if (ch === '"' || ch === "'") {
      i = skipQuoted(value, i, ch);
      continue;
    }
    if (ch === '(') paren += 1;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket += 1;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === separator && paren === 0 && bracket === 0) {
      parts.push(value.slice(start, i));
      start = i + 1;
    }
    i += 1;
  }
  parts.push(value.slice(start));
  return parts;
}

export function parseDeclarations(body: string): Declaration[] | null {
  const parts = splitTopLevel(body, ';');
  const declarations: Declaration[] = [];
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const colon = trimmed.indexOf(':');
    if (colon <= 0) return null;
    const property = trimmed.slice(0, colon).trim();
    const value = trimmed.slice(colon + 1).trim();
    if (!/^-?-?[a-zA-Z0-9_-]+$/.test(property)) return null;
    declarations.push({ property, value });
  }
  return declarations;
}
