/**
 * Writes the Tailwind `@source` lists for every page's route utilities CSS
 * (site/route-utilities/<page>.css).
 *
 * The entry stylesheet only scans the site shell (site/styles.css). A page
 * carries the classes it renders: the route stylesheet it imports lists the
 * modules that page can mount, including the ones it loads lazily. Paths are
 * read off the import graph, so they follow the code instead of being kept by
 * hand. Run `bun run route-utilities` after adding or removing page imports;
 * `bun run test` fails while the files are out of date.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pagesDir = join(root, 'site/pages');
const outDir = join(root, 'site/route-utilities');

/** The eager shell modules site/styles.css scans for every page. */
export const SHELL_SOURCES = [
  'app.tsx',
  'index.html',
  'components/site-header.tsx',
  'components/site-footer.tsx',
  'components/site-brand.tsx',
  'components/subscribe-form.tsx',
  'components/skip-link.tsx',
  'components/loading-icon.tsx',
  'components/account-avatar.tsx',
  'components/account-menu.tsx',
  'components/account-menu-signed-in.tsx',
  'components/header-links.tsx',
  'components/language-switcher.tsx',
  'components/language-menu.tsx',
  'components/theme-switcher.tsx',
  'components/theme-menu.tsx',
  'components/theme-options.tsx',
  'components/theme-settings.tsx',
  'components/theme-toggle.tsx',
  'components/site-menu-drawer.tsx',
  'components/toast-host.tsx',
  'components/umami-analytics.tsx',
  'components/docs/loading.tsx',
  'components/docs/search.tsx',
  'components/docs/search-modal.tsx',
];

const ENTRY_POINTS = new Map([
  ['heroui-editor', 'src/index.ts'],
  ['heroui-editor/runtime', 'src/runtime.ts'],
  ['heroui-editor/table', 'src/table.ts'],
  ['heroui-editor/migrate', 'src/migrate.ts'],
  ['heroui-editor/docx', 'src/docx.ts'],
  ['heroui-editor/word', 'src/word.ts'],
  ['heroui-editor/zip', 'src/zip.ts'],
  ['heroui-editor/blocks', 'src/block-editor-entry.ts'],
  ['heroui-editor/extend', 'src/extend.ts'],
  ['heroui-editor/reader', 'src/reader.tsx'],
  ['heroui-editor/reader/code', 'src/reader-code.ts'],
  ['heroui-editor/reader/math', 'src/reader-math.ts'],
  ['heroui-editor/reader/mermaid', 'src/reader-mermaid.ts'],
  ['heroui-editor/reader/lightbox', 'src/reader-lightbox.ts'],
]);

const EXTENSIONS = [
  '',
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.css',
  '.mdx',
  '/index.ts',
  '/index.tsx',
];

/** A specifier from `code` that the browser mounts. Type-only imports are
 * dropped: they never render a class. */
function specifiers(code: string, options: { lazy: boolean }): string[] {
  const found: string[] = [];
  const imports =
    /(?:^|\n)[ \t]*(?:import|export)\s+(type\s+)?([\s\S]*?)\s*from\s*['"]([^'"]+)['"]|(?:^|\n)[ \t]*import\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  let match = imports.exec(code);
  while (match) {
    let specifier: string | null = null;
    if (match[1]) specifier = null;
    else if (match[2] !== undefined && match[3] !== undefined) {
      const clause = match[2];
      const braces = clause.match(/\{([\s\S]*)\}/);
      const named = braces
        ? braces[1]
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean)
        : [];
      const namedValues = named.filter((part) => !/^type\s/.test(part));
      const rest = braces
        ? clause.replace(braces[0], '').replace(/,/g, '').trim()
        : clause.trim();
      if (rest || namedValues.length > 0 || !braces) specifier = match[3];
    } else if (match[4]) specifier = match[4];
    else if (match[5] && options.lazy) specifier = match[5];
    if (specifier) found.push(specifier);
    match = imports.exec(code);
  }
  if (options.lazy) {
    const globs =
      /import\.meta\.glob\s*(?:<[^>]*>)?\s*\(\s*(\[[^\]]*\]|['"][^'"]+['"])/g;
    let glob = globs.exec(code);
    while (glob) {
      for (const [, spec] of glob[1].matchAll(/['"]([^'"]+)['"]/g))
        found.push(spec);
      glob = globs.exec(code);
    }
  }
  return found;
}

function resolveFile(from: string, specifier: string): string | null {
  const clean = specifier.split('?')[0] ?? '';
  if (!clean || clean.startsWith('virtual:') || clean.startsWith('node:'))
    return null;
  if (ENTRY_POINTS.has(clean)) return join(root, ENTRY_POINTS.get(clean)!);
  if (clean.startsWith('heroui-editor/')) return null;
  if (!clean.startsWith('.')) return null;
  const base = resolve(dirname(from), clean);
  for (const extension of EXTENSIONS) {
    const file = base + extension;
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

function globFiles(from: string, pattern: string): string[] {
  const absolute = resolve(dirname(from), pattern);
  const dir = dirname(absolute);
  if (!existsSync(dir)) return [];
  const glob = absolute.slice(dir.length + 1);
  const test = new RegExp(
    '^' +
      glob
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*\*/g, '.*')
        .replace(/\*/g, '[^/]*') +
      '$'
  );
  const files: string[] = [];
  const visit = (path: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const child = join(path, entry.name);
      if (entry.isDirectory()) visit(child);
      else if (test.test(relative(dir, child).split(sep).join('/')))
        files.push(child);
    }
  };
  visit(dir);
  return files;
}

/** `site/...` modules one page can mount: its static graph plus the chunks it
 * lazy loads. The editor package is left out: site/editor-styles.css scans it
 * and arrives with the editor. */
function pageSources(pageFile: string): string[] {
  const seen = new Set<string>();
  const queue = [pageFile];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (seen.has(file) || !existsSync(file)) continue;
    if (!statSync(file).isFile()) continue;
    seen.add(file);
    if (file.endsWith('.css')) continue;
    let code = readFileSync(file, 'utf8');
    if (file.endsWith('.mdx')) {
      // Examples live in fenced code blocks and are not imports.
      code = code.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    }
    for (const specifier of specifiers(code, { lazy: true })) {
      if (specifier.startsWith('import.meta.glob')) continue;
      if (specifier.includes('*')) {
        for (const scanned of globFiles(file, specifier))
          if (!seen.has(scanned)) queue.push(scanned);
        continue;
      }
      const next = resolveFile(file, specifier);
      if (next && !seen.has(next)) queue.push(next);
    }
  }
  return [...seen]
    .map((file) => relative(root, file).split(sep).join('/'))
    .filter(
      (file) =>
        file.startsWith('site/') &&
        !file.startsWith('site/i18n/') &&
        /\.(?:tsx?|mdx|html)$/.test(file)
    )
    .sort();
}

/** Every source file in a directory tree, to spot a directory that is fully
 * covered and can be named once. */
function directorySources(dir: string): string[] {
  const files: string[] = [];
  const visit = (path: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const file = join(path, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (/\.(?:tsx?|mdx|html)$/.test(entry.name)) files.push(file);
    }
  };
  visit(dir);
  return files;
}

/** Shortens the file list: a directory whose every source file is listed is
 * named once. */
function sourceLines(files: readonly string[]): string[] {
  const remaining = new Set(files);
  const lines: string[] = [];
  const directories = new Set(
    [...remaining].map((file) => posix.dirname(file))
  );
  const ordered = [...directories].sort(
    (a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b)
  );
  for (const dir of ordered) {
    if (dir === 'site') continue;
    const children = directorySources(join(root, dir))
      .map((file) => relative(root, file).split(sep).join('/'))
      .filter((file) => file.startsWith('site/'));
    if (children.length > 1 && children.every((file) => remaining.has(file))) {
      for (const file of children) remaining.delete(file);
      lines.push(`@source "../${dir.replace(/^site\//, '')}";`);
    }
  }
  for (const file of [...remaining].sort())
    lines.push(`@source "../${file.replace(/^site\//, '')}";`);
  return lines;
}

export function routeUtilitiesFile(page: string): {
  name: string;
  content: string;
} {
  const sources = pageSources(join(pagesDir, page));
  const shell = SHELL_SOURCES.map((file) => `site/${file}`).filter((file) =>
    existsSync(join(root, file))
  );
  const lines = sourceLines(
    [...new Set([...shell, ...sources])].sort()
  );
  const name = page.replace(/\.tsx$/, '.css');
  const content = `/* Generated by scripts/route-utilities.ts: the classes this page renders.
 * Run \`bun run route-utilities\` after changing which modules it imports. */
@layer properties, theme, base, components, utilities;
@reference "../styles.css";
@import "tailwindcss/utilities" layer(utilities) source(none);

${lines.join('\n')}
`;
  return { name, content };
}

export function routeUtilities(): Map<string, string> {
  const files = new Map<string, string>();
  for (const page of readdirSync(pagesDir)
    .filter((name) => name.endsWith('.tsx'))
    .sort()) {
    const { name, content } = routeUtilitiesFile(page);
    files.set(name, content);
  }
  return files;
}

function main(): void {
  const expected = routeUtilities();
  const check = process.argv.includes('--check');
  const problems: string[] = [];
  mkdirSync(outDir, { recursive: true });
  for (const [name, content] of expected) {
    const file = join(outDir, name);
    const current = existsSync(file) ? readFileSync(file, 'utf8') : null;
    if (current === content) continue;
    if (check) problems.push(`site/route-utilities/${name}`);
    else writeFileSync(file, content);
  }
  for (const name of readdirSync(outDir)) {
    if (!expected.has(name) && name.endsWith('.css')) {
      if (check) problems.push(`site/route-utilities/${name} (stale)`);
      else rmSync(join(outDir, name));
    }
  }
  if (problems.length > 0) {
    console.error(
      `Route utilities are out of date:\n${problems.join('\n')}\n` +
        'Run `bun run route-utilities`.'
    );
    process.exit(1);
  }
  if (!check)
    console.info(`Wrote ${expected.size} route utility stylesheets`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
