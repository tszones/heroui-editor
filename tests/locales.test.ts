import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

import {
  checkLocale,
  checkLocales,
  formatLocaleReport,
  shippedLocales,
} from '../scripts/locale-check.ts';
import type { EditorMessagesOverride } from '../src/editor-messages.tsx';
import { formatCount, formatMessage } from '../src/message-format.ts';

describe('languages the package ships', () => {
  test('have no wrong labels, and list the ones still in English', async () => {
    const reports = await checkLocales();
    expect(reports.map(({ locale }) => locale).sort()).toEqual(
      ['ar', 'de', 'es', 'fr', 'ja', 'ko', 'pt-BR', 'zh-CN', 'zh-TW'].sort()
    );
    expect(reports.flatMap(({ problems }) => problems)).toEqual([]);
    const missing = reports.filter(({ untranslated }) => untranslated.length);
    if (missing.length) console.warn(formatLocaleReport(missing));
  });

  test('a line never breaks before French punctuation or a percent sign', async () => {
    const leaves = (value: unknown): string[] =>
      typeof value === 'string'
        ? [value]
        : Object.values(value ?? {}).flatMap(leaves);
    for (const { tag, messages } of await shippedLocales())
      for (const text of leaves(messages)) {
        expect(`${tag} ${text}`).not.toMatch(/ %/);
        if (tag === 'fr') expect(text).not.toMatch(/[^,] [:;?!»]|« /);
      }
  });

  test('a label has the placeholders of English, each as often', () => {
    const wrong = (messages: EditorMessagesOverride) =>
      checkLocale('de', { locale: 'de', ...messages }).problems;
    expect(wrong({ find: { matchCount: '{count} / {index}' } })).toEqual([]);
    expect(wrong({ find: { matchCount: '{index} {index}' } })).toEqual([
      'find.matchCount needs {count, index}, has {index, index}',
    ]);
    expect(wrong({ find: { matchCount: '{index} {count} {count}' } })).toEqual([
      'find.matchCount needs {count, index}, has {count, count, index}',
    ]);
    expect(wrong({ find: { matchCount: '{index} {count' } })).toEqual([
      'find.matchCount needs {count, index}, has {index}',
      'find.matchCount has a brace that nothing fills',
    ]);
  });

  test('a plural is only in a label whose code fills it', () => {
    // 0.7.0 showed "{count, plural, one {# Wort} ..." in the status styles.
    const words = '{count, plural, one {# Wort} other {# Wörter}}';
    const problems = (messages: EditorMessagesOverride) =>
      checkLocale('de', { locale: 'de', ...messages }).problems;
    expect(problems({ writing: { words } })).toEqual([]);
    expect(problems({ status: { words } })).toEqual([
      'status.words is filled without plurals, write it without one',
    ]);
  });

  test('a label without a translation is listed, not an error', () => {
    const report = checkLocale('ja', { locale: 'ja', find: { done: '完了' } });
    expect(report.problems).toEqual([]);
    expect(report.untranslated).toContain('find.findLabel');
    expect(report.untranslated).not.toContain('find.done');
    expect(formatLocaleReport([report])).toContain(
      'find.findLabel shows English'
    );
  });

  test('wrong keys, placeholders, plurals and tags are errors', () => {
    const { problems } = checkLocale('ar', {
      locale: 'fa',
      find: {
        matchCount: '{index}',
        moreMatches: '{count, plural, one {# x} other {# x}}',
        done: ' ',
        gone: 'x',
      } as Record<string, string>,
    });
    expect(problems).toEqual([
      'locale is "fa", the entry is "ar"',
      'find.matchCount needs {count, index}, has {index}',
      'find.moreMatches has no plural form for zero, two, few, many',
      'find.done is empty',
      'find.gone is not an editor label',
    ]);
  });
});

describe('counts and numbers', () => {
  const words =
    '{count, plural, zero {# كلمة} one {كلمة واحدة} two {كلمتان} few {# كلمات} many {# كلمة} other {# كلمة}}';

  test('pick the plural form of the language', () => {
    const say = (count: number) => formatMessage(words, { count }, 'ar');
    expect(say(1)).toBe('كلمة واحدة');
    expect(say(2)).toBe('كلمتان');
    expect(say(3)).toContain('كلمات');
    expect(say(11)).toContain('كلمة');
  });

  test('write numbers the way the language writes them', () => {
    const count = 12_345;
    expect(formatMessage('{count}', { count }, 'de')).toBe('12.345');
    expect(formatMessage('{count}', { count }, 'en')).toBe('12,345');
  });

  test('a bare noun from an older translation still works', () => {
    expect(formatCount(1, 'word', 'words')).toBe('1 word');
    expect(formatCount(2, 'word', 'words')).toBe('2 words');
  });
});

const source = join(import.meta.dirname, '../src');
const spoken = new Set([
  'alt',
  'aria-description',
  'aria-label',
  'aria-roledescription',
  'aria-valuetext',
  'description',
  'label',
  'placeholder',
  'title',
]);

/** Words in JSX that no language file can replace. */
function fixedWords(file: string): string[] {
  const text = readFileSync(join(source, file), 'utf8');
  const tree = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    const words =
      ts.isJsxText(node) ||
      (ts.isStringLiteralLike(node) &&
        ts.isJsxAttribute(node.parent) &&
        spoken.has(node.parent.name.getText()))
        ? node.text.trim()
        : '';
    if (/\p{L}{2}/u.test(words)) {
      const { line } = tree.getLineAndCharacterOfPosition(node.getStart());
      found.push(`${file}:${line + 1} ${words}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

test('no control has words outside the language files', () => {
  const files = readdirSync(source, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith('.tsx'));
  expect(files.length).toBeGreaterThan(50);
  expect(files.flatMap(fixedWords)).toEqual([]);
});
