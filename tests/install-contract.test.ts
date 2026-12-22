import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import manifest from '../package.json';
import { starters } from '../scripts/framework-starters.ts';
import { coreManifest } from '../scripts/pack-core.ts';
import { missingStyles } from '../src/style-check.ts';

const src = join(import.meta.dir, '../src');
const sources = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.d.ts'))
  .map((file) => ({ file, code: readFileSync(join(src, file), 'utf8') }));

// These run on the server or are plain text, so they must not become client code.
const serverEntries = [
  './locales/zh-CN',
  './migrate',
  './reader',
  './reader/code',
  './reader/math',
];

describe('the package runs in a new app without extra setup', () => {
  test('no module imports CSS, which Node cannot load during server rendering', () => {
    const importers = sources
      .filter(({ code }) => /import\s+['"][^'"]+\.css['"]/.test(code))
      .map(({ file }) => file);
    expect(importers).toEqual([]);
  });

  test('styles.css carries every stylesheet of the package', () => {
    // reader.css is the entry for pages that never load the editor.
    const entries = ['styles.css', 'reader.css'];
    const entry = readFileSync(join(src, 'styles.css'), 'utf8');
    for (const file of readdirSync(src))
      if (file.endsWith('.css') && !entries.includes(file))
        expect(entry).toContain(`@import "./${file}";`);
  });

  test('modules imported only for their side effects survive tree shaking', () => {
    const kept = coreManifest(true, manifest).sideEffects;
    for (const { code } of sources)
      for (const [, path] of code.matchAll(/^import '(\.\/[^']+)';$/gm))
        expect(kept).toContain(
          path.replace('./', './dist/').replace(/\.tsx?$/, '.js')
        );
  });

  test('every package the source imports is declared', () => {
    const { dependencies, peerDependencies } = coreManifest(true, manifest);
    const declared = { ...dependencies, ...peerDependencies };
    for (const { file, code } of sources)
      for (const [, name] of code.matchAll(
        /(?:from|import|import\() ?'((?:@[\w-]+\/)?[\w-]+)[^']*'/g
      ))
        expect([file, name, name in declared]).toEqual([file, name, true]);
  });

  test('React Aria comes from the HeroUI copy the app uses', () => {
    for (const { file, code } of sources)
      expect([file, /['"](react-aria|@internationalized)/.test(code)]).toEqual([
        file,
        false,
      ]);
  });

  test('the oldest versions we accept are the ones we test', () => {
    const { peerDependencies } = coreManifest(true, manifest);
    for (const [name, version] of Object.entries(
      starters['vite-min']?.oldest ?? {}
    ))
      expect(peerDependencies[name]).toBe('^' + version);
  });

  test('every entry can be imported from a server component', () => {
    for (const [name, entry] of Object.entries(manifest.exports)) {
      const code = readFileSync(join(src, '..', entry.import), 'utf8');
      expect({ name, client: code.startsWith("'use client';") }).toEqual({
        name,
        client: !serverEntries.includes(name),
      });
    }
  });

  test('no class list asks a CSS build for ::highlight()', () => {
    for (const { code } of sources)
      expect(code).not.toMatch(/\[&[^\]\s]*::highlight/);
  });

  // The trigger root warns in development when it has no trigger inside it.
  test('dialogs without a trigger are controlled on the backdrop', () => {
    for (const { code } of sources)
      expect(code).not.toMatch(/<(Modal|AlertDialog)\s+isOpen/);
  });
});

test('a missing setup step is named', () => {
  const read = (loaded: string[]) => (name: string) =>
    loaded.includes(name) ? '1' : '';
  const all = ['--heroui-editor-styles', '--accent', '--surface'];
  expect(missingStyles(read([]))).toContain('Tailwind CSS v4');
  expect(missingStyles(read(all.slice(0, 1)))).toContain('@heroui/styles');
  expect(missingStyles(read(all))).toBeUndefined();
});
