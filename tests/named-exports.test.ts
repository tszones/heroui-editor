import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import manifest from '../package.json';
import { nameExports } from '../scripts/named-exports.ts';

const root = join(import.meta.dirname, '..');
const compiled = (path: string) =>
  ts.transpileModule(readFileSync(path, 'utf8'), {
    fileName: path,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2023,
      verbatimModuleSyntax: true,
    },
  }).outputText;

test('every group an entry point passes on is spelled out in the package', async () => {
  const entries = Object.values(manifest.exports).flatMap((entry) =>
    typeof entry === 'object' && /\.tsx?$/.test(entry.import)
      ? [join(root, entry.import)]
      : []
  );
  let groups = 0;
  for (const entry of entries) {
    const code = compiled(entry);
    const paths = [...code.matchAll(/^export \* from ["'](.+)["'];$/gm)].map(
      ([, path]) => join(entry, '..', path)
    );
    groups += paths.length;
    const named = nameExports(code, (path) =>
      compiled(join(entry, '..', path))
    );
    expect(named).not.toMatch(/^export \*/m);
    for (const path of paths)
      for (const name of Object.keys(await import(path)))
        expect(named).toMatch(
          new RegExp(`[{,] ${name.replace('$', '\\$')}[ ,]`)
        );
  }
  expect(groups).toBeGreaterThan(5);
}, 60_000);

test('a name has one import path, apart from old and shared ones', async () => {
  // Block files run in `DocumentReader` too, which must not load the editor.
  const old = new Set(['localizedText', 'useLocalizedText']);
  // `heroui-editor/blocks` is an editor of its own, with its own language.
  for (const name of [
    '$getMentionId',
    'EditorMessagesProvider',
    'useEditorMessages',
  ])
    old.add(name);
  for (const file of ['deprecated.ts', 'deprecated-table.ts'])
    for (const name of Object.keys(await import(join(root, 'src', file))))
      old.add(name);
  const paths = new Map<string, string[]>();
  for (const [path, entry] of Object.entries(manifest.exports)) {
    // Every language file exports its own `messages`.
    if (typeof entry !== 'object' || path.startsWith('./locales')) continue;
    if (!/\.tsx?$/.test(entry.import)) continue;
    for (const name of Object.keys(await import(join(root, entry.import))))
      paths.set(name, [...(paths.get(name) ?? []), path]);
  }
  const doubled = [...paths].filter(
    ([name, from]) => from.length > 1 && !old.has(name)
  );
  expect(doubled).toEqual([]);
}, 60_000);

test('an export it cannot name stops the build', () => {
  const pass = (code: string) => () =>
    nameExports('export * from "./part.js";', () => code);
  expect(
    pass('const a = 1;\nexport const b = a, c = 2;\nexport function d() {}')()
  ).toBe('export { b, c, d } from "./part.js";');
  for (const code of [
    'export * from "./more.js";',
    'export const { a } = b;',
    'export default 1;',
    'const a = 1;',
  ])
    expect(pass(code)).toThrow('./part.js');
});
