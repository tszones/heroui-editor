import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { locales } from '../i18n/config.ts';
import { docCatalog } from './doc-catalog.ts';

const packageRoot = fileURLToPath(new URL('../../', import.meta.url));

/** The Next.js project whose files the recipe pages show. */
export const recipesFolder = 'examples/recipes';
const recipesRoot = join(packageRoot, recipesFolder);

const languages: Record<string, string> = {
  '.css': 'css',
  '.json': 'json',
  '.mjs': 'js',
  '.ts': 'ts',
  '.tsx': 'tsx',
};

const recipeTag = /^<RecipeFile path="([^"]+)" \/>$/;

export function recipePath(line: string): string | undefined {
  return line.match(recipeTag)?.[1];
}

/** Pages only show files of the recipe project, never a path that leaves it. */
export function recipeFile(path: string): string {
  const file = join(recipesRoot, path);
  if (
    !languages[extname(path)] ||
    path.startsWith('..') ||
    path !== relative(recipesRoot, file).split(sep).join('/') ||
    realpathSync(file) !== join(realpathSync(recipesRoot), path)
  )
    throw new Error(`Unknown recipe file: ${path}`);
  return file;
}

/** The whole file as a Markdown code block. */
export function recipeFence(path: string, meta = ''): string {
  const code = readFileSync(recipeFile(path), 'utf8').trimEnd();
  if (code.includes('```')) throw new Error(`${path} contains a code fence`);
  return ['```' + languages[extname(path)] + meta, code, '```'].join('\n');
}

export function docSource(locale: string, slug: string): string {
  const folder = locale === 'en' ? 'site/docs' : `site/docs/${locale}`;
  return readFileSync(join(packageRoot, folder, `${slug}.mdx`), 'utf8');
}

/** Files a guide shows, in page order. */
export function filesOnPage(locale: string, slug: string): string[] {
  return docSource(locale, slug)
    .split('\n')
    .flatMap((line) => recipePath(line) ?? []);
}

/** Which guides show each file, so an error can name the page to fix. */
export function recipePages(): Map<string, string[]> {
  const pages = new Map<string, string[]>();
  for (const { slug } of docCatalog)
    for (const path of new Set(
      locales.flatMap((locale) => filesOnPage(locale, slug))
    ))
      pages.set(path, [...(pages.get(path) ?? []), `/docs/${slug}`]);
  return pages;
}

/** Every file of the recipe project that a reader could copy. */
export function recipeProjectFiles(): string[] {
  const skipped = new Set(['node_modules', '.next', 'next-env.d.ts']);
  const visit = (folder: string): string[] =>
    readdirSync(join(recipesRoot, folder), { withFileTypes: true }).flatMap(
      (entry) => {
        if (skipped.has(entry.name)) return [];
        const path = folder ? `${folder}/${entry.name}` : entry.name;
        if (entry.isDirectory()) return visit(path);
        return languages[extname(entry.name)] ? [path] : [];
      }
    );
  return visit('').sort();
}

/** Puts the real file where a guide says `<RecipeFile path="…" />`. */
export function recipeFiles(): Plugin {
  return {
    name: 'editor-recipe-files',
    enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('.mdx') || !source.includes('<RecipeFile ')) return;
      const code = source
        .split('\n')
        .map((line) => {
          const path = recipePath(line);
          if (!path) return line;
          this.addWatchFile(recipeFile(path));
          return recipeFence(path, ` file=${path}`);
        })
        .join('\n');
      return { code, map: null };
    },
  };
}

/** Shiki copies these to the `<pre>`; `CodeBlock` shows the name above it. */
export function codeFileName(meta: string): Record<string, string> | undefined {
  const file = meta.match(/(?:^|\s)file=(\S+)/)?.[1];
  return file ? { 'data-file': file } : undefined;
}
