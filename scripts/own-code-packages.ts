import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';

const require = createRequire(import.meta.url);

/**
 * npm, yarn and bun put a package at the top of `node_modules` when the project
 * has no other version of it. `@lexical/react` does not bring these two, so in a
 * project with another Lexical they would land there without their neighbours,
 * each with a Lexical of its own, and the editor would not start.
 */
const code = '@lexical/code';
const prism = '@lexical/code-prism';
const folder = 'code-prism';

/** `@lexical/code` only passes on `@lexical/code-core`, which stays beside us. */
export function ownCodeDependencies(dependencies: Record<string, string>) {
  const { [code]: version, [prism]: _, ...rest } = dependencies;
  if (!version) return dependencies;
  return Object.fromEntries(
    Object.entries({
      ...rest,
      '@lexical/code-core': version,
      '@lexical/extension': version,
    }).sort(([a], [b]) => a.localeCompare(b))
  );
}

/** Copies the highlighter into `dist` and points every import at it. */
export function ownCodePackages(dist: string) {
  const files = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter(
    (file) => /\.(js|d\.ts)$/.test(file)
  );
  for (const file of files) {
    const path = join(dist, file);
    const before = readFileSync(path, 'utf8');
    const own = `${relative(dirname(path), dist) || '.'}/${folder}/index.js`;
    const after = before
      .replaceAll(`'${prism}'`, `'${own}'`)
      .replaceAll(`'${code}'`, `'${code}-core'`);
    if (after !== before) writeFileSync(path, after);
  }
  const root = dirname(require.resolve(`${prism}/package.json`));
  const from = join(root, 'dist');
  const to = join(dist, folder);
  mkdirSync(to);
  for (const file of ['CodeHighlighterPrism.d.ts', 'FacadePrism.d.ts'])
    copyFileSync(join(from, file), join(to, file));
  // One build is enough: the entry that picks one at run time ships both.
  copyFileSync(join(from, 'LexicalCodePrism.prod.js'), join(to, 'index.js'));
  copyFileSync(join(from, 'index.d.ts'), join(to, 'index.d.ts'));
  copyFileSync(join(root, 'LICENSE'), join(to, 'LICENSE'));
}
