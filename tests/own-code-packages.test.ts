import { afterAll, expect, test } from 'bun:test';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ElementNode } from 'lexical';
import manifest from '../package.json';
import {
  ownCodeDependencies,
  ownCodePackages,
} from '../scripts/own-code-packages.ts';
import { coreManifest } from '../scripts/pack-core.ts';
import { assertOneLexical } from '../src/one-lexical.ts';

const dist = mkdtempSync(join(tmpdir(), 'heroui-editor-own-'));
afterAll(() => rmSync(dist, { recursive: true, force: true }));

// Without a counterpart in the project's own Lexical, npm, yarn and bun install
// these at the top, each with a second Lexical, and the editor does not start.
test('the package does not depend on what only we bring', () => {
  const { dependencies } = coreManifest(true, manifest);
  expect(Object.keys(dependencies)).not.toContain('@lexical/code');
  expect(Object.keys(dependencies)).not.toContain('@lexical/code-prism');
  expect(dependencies['@lexical/code-core']).toBe(dependencies.lexical);
  expect(dependencies['@lexical/extension']).toBe(dependencies.lexical);
  expect(ownCodeDependencies({ react: '1' })).toEqual({ react: '1' });
});

test('the built files import the highlighter that is packed with them', () => {
  mkdirSync(join(dist, 'locales'));
  const imports = `import { CodeNode } from '@lexical/code';\nimport { PrismTokenizer } from '@lexical/code-prism';\n`;
  writeFileSync(join(dist, 'index.js'), imports);
  writeFileSync(join(dist, 'locales/a.d.ts'), imports);
  ownCodePackages(dist);
  expect(readFileSync(join(dist, 'index.js'), 'utf8')).toBe(
    `import { CodeNode } from '@lexical/code-core';\nimport { PrismTokenizer } from './code-prism/index.js';\n`
  );
  expect(readFileSync(join(dist, 'locales/a.d.ts'), 'utf8')).toContain(
    `from '../code-prism/index.js'`
  );
  const { dependencies } = coreManifest(true, manifest);
  const files = readdirSync(join(dist, 'code-prism'));
  expect(files).toContain('LICENSE');
  for (const file of files.filter((name) => name !== 'LICENSE')) {
    const text = readFileSync(join(dist, 'code-prism', file), 'utf8');
    for (const [, name] of text.matchAll(
      /(?:from|import)\s*['"]((?:@[\w-]+\/)?[\w-]+)/g
    ))
      expect([file, name, name in dependencies]).toEqual([file, name, true]);
    for (const [, path] of text.matchAll(/from\s*'\.\/([^']+)\.js'/g))
      expect(files).toContain(`${path}.d.ts`);
  }
});

test('several copies of Lexical fail with what to do about it', () => {
  expect(() => assertOneLexical()).not.toThrow();
  class OtherElement {}
  class OtherHeading extends OtherElement {}
  expect(() => assertOneLexical([ElementNode, OtherHeading])).toThrow(
    '@lexical/react'
  );
});
