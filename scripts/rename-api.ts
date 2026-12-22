/**
 * Moves code from the names of 0.8 to those of 0.9. Run it again whenever
 * another branch brings old names in; a second run changes nothing.
 *
 *   bun scripts/rename-api.ts            this package, with the old-name exports
 *   bun scripts/rename-api.ts ../my-app  any other project
 *   … --check                            changes nothing, fails if work is left
 *
 * Run `bun run typecheck` afterwards: it finds what no rule covers.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { byHand } from './rename-api/names.ts';
import { oldNames } from './rename-api/old-names.ts';
import { rewrite } from './rename-api/rewrite.ts';

const home = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
const check = process.argv.includes('--check');
const target = resolve(
  process.argv.slice(2).find((argument) => !argument.startsWith('--')) ?? home
);

const skippedDirectories = new Set([
  'node_modules',
  'dist',
  'artifacts',
  'public',
  'vendor',
  'migrations',
]);
/** These speak about the old names. */
const skippedFiles =
  /(^|\/)(CHANGELOG\.md|deprecat[^/]*|rename-api([^/]*|\/[^/]*)|upgrade-[^/]*)$/;

function* sources(directory: string): Generator<string> {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.name.startsWith('.')) continue;
    if (entry.isDirectory()) {
      if (!skippedDirectories.has(entry.name)) yield* sources(path);
    } else if (/\.(tsx?|mjs|mdx?)$/.test(entry.name)) yield path;
  }
}

function moduleSources(): Map<string, string> {
  const files = new Map<string, string>();
  for (const path of sources(join(home, 'src'))) {
    const name = relative(join(home, 'src'), path);
    if (!name.startsWith('deprecat'))
      files.set(name, readFileSync(path, 'utf8'));
  }
  return files;
}

const byHandPattern = new RegExp(
  `(?<![\\w$.'"-])(${Object.keys(byHand).join('|')})(?=[\\s=(,])`,
  'g'
);

/** The formatter sorts imports and breaks lines; neither counts as a change. */
const exportsOf = (source: string) =>
  source.slice(source.indexOf('/** @deprecated')).replace(/[\s,]+/g, '');

const importsName = (source: string, name: string) =>
  new RegExp(`import\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from`).test(source);

function main() {
  const changed: string[] = [];
  const left: string[] = [];
  for (const path of statSync(target).isDirectory()
    ? sources(target)
    : [target]) {
    if (skippedFiles.test(path)) continue;
    const source = readFileSync(path, 'utf8');
    const next = rewrite(path, source);
    const name = relative(target, path) || path;
    if (next !== source) {
      changed.push(name);
      if (!check) writeFileSync(path, next);
    }
    if (!/heroui-editor/.test(path) && !/heroui-editor/.test(source)) continue;
    next.split('\n').forEach((line, index) => {
      for (const [, word] of line.matchAll(byHandPattern))
        if (word === 'onChangeDetails' || importsName(next, word))
          left.push(`${name}:${index + 1}  ${word} → ${byHand[word]}`);
    });
  }
  if (target === home) {
    const path = join(home, 'src/deprecated-names.ts');
    const next = oldNames(moduleSources());
    if (exportsOf(readFileSync(path, 'utf8')) !== exportsOf(next)) {
      changed.push('src/deprecated-names.ts');
      if (!check) writeFileSync(path, next);
    }
  }
  const report = changed.map((name) => (check ? `old names: ${name}` : name));
  if (left.length > 0) report.push('', 'By hand:', ...left);
  report.push('', `${changed.length} files ${check ? 'to change' : 'changed'}`);
  process.stdout.write(`${report.join('\n')}\n`);
  if (check && changed.length > 0) process.exit(1);
}

main();
