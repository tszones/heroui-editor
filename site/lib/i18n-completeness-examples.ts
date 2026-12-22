import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { I18nIssue } from './i18n-completeness-compare.ts';
import {
  type EditorPackageLayout,
  editorIssuePath,
} from './i18n-completeness-paths.ts';

const EXAMPLES_DIRECTORY = 'site/examples';

/** Format names that stay English in every locale. */
const ALLOWED_LITERALS = new Set(['Markdown', 'HTML']);

/**
 * Gallery examples must take button text, aria names and chrome headings from
 * the catalog (or EditorMessages). A quoted English label inside those spots
 * is the leak this check exists to catch.
 */
export function exampleActionLiteralIssues(
  source: string,
  file: string
): I18nIssue[] {
  const issues: I18nIssue[] = [];
  for (const body of buttonBodies(source))
    pushLiterals(issues, file, chromeLiterals(body));
  for (const match of source.matchAll(
    /\b(?:aria-label|ariaLabel|textValue)="([^"]*)"/g
  ))
    pushLiterals(issues, file, [match[1] ?? '']);
  for (const match of source.matchAll(
    /<(?:p|h2|h3|label|Label|Drawer\.Heading)\b[^>]*>\s*([^<{][^<]*?)\s*<\/(?:p|h2|h3|label|Label|Drawer\.Heading)>/g
  ))
    pushLiterals(issues, file, [match[1] ?? '']);
  return issues;
}

export async function checkExampleActionLiterals(
  layout: EditorPackageLayout
): Promise<I18nIssue[]> {
  const dir = join(layout.packageRoot, EXAMPLES_DIRECTORY);
  let names: string[];
  try {
    names = (await readdir(dir)).filter((name) => name.endsWith('.tsx')).sort();
  } catch {
    return [];
  }
  const issues: I18nIssue[] = [];
  for (const name of names) {
    const source = await readFile(join(dir, name), 'utf8');
    issues.push(
      ...exampleActionLiteralIssues(
        source,
        editorIssuePath(layout, `${EXAMPLES_DIRECTORY}/${name}`)
      )
    );
  }
  return issues;
}

function buttonBodies(source: string): string[] {
  const bodies: string[] = [];
  let index = 0;
  while (index < source.length) {
    const start = source.indexOf('<Button', index);
    if (start < 0 || !isTagName(source, start + 1)) break;
    const openEnd = tagEnd(source, start);
    if (openEnd < 0) break;
    const close = source.indexOf('</Button>', openEnd);
    if (close < 0) break;
    bodies.push(source.slice(openEnd + 1, close));
    index = close + '</Button>'.length;
  }
  return bodies;
}

function isTagName(source: string, nameStart: number): boolean {
  const next = source[nameStart + 'Button'.length];
  return next === undefined || /[\s>/]/.test(next);
}

/** End of an opening tag, ignoring `>` inside quotes or JSX expressions. */
function tagEnd(source: string, start: number): number {
  let quote: '"' | "'" | null = null;
  let braces = 0;
  for (let index = start; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (char === '\\') {
        index += 1;
        continue;
      }
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '{') braces += 1;
    else if (char === '}') braces = Math.max(0, braces - 1);
    else if (char === '>' && braces === 0) return index;
  }
  return -1;
}

function chromeLiterals(body: string): string[] {
  const text = body.replace(/<[^>]+>/g, ' ');
  const values = [...quotedLiterals(text)];
  const raw = text
    .replace(/\{[\s\S]*?\}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (raw) values.push(raw);
  return values;
}

function quotedLiterals(source: string): string[] {
  return [...source.matchAll(/'([^'\\]*)'|"([^"\\]*)"/g)].map(
    (match) => match[1] ?? match[2] ?? ''
  );
}

function pushLiterals(issues: I18nIssue[], file: string, values: string[]) {
  for (const value of values) {
    const label = value.trim();
    if (!label || ALLOWED_LITERALS.has(label) || !/[A-Za-z]{3,}/.test(label))
      continue;
    issues.push({
      file,
      key: label,
      message: 'hardcoded English example action',
    });
  }
}
