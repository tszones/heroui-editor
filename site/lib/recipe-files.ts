import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { type Locale, locales } from '../i18n/config.ts';
import { docCatalog } from './doc-catalog.ts';
import { docFile } from './doc-file.ts';

const packageRoot = fileURLToPath(new URL('../../', import.meta.url));

/** The Next.js project whose files the recipe pages show. */
export const recipesFolder = 'examples/recipes';

export const tutorialsFolder = 'examples/tutorials';
/** Each tutorial has a project of its own: `blog:lib/db.ts` is a file of `blog`. */
export const tutorialProjects = ['blog', 'review', 'word'] as const;
export type TutorialProject = (typeof tutorialProjects)[number];

function locate(id: string): { folder: string; path: string } {
  const project = tutorialProjects.find((name) => id.startsWith(`${name}:`));
  return project
    ? {
        folder: join(packageRoot, tutorialsFolder, project),
        path: id.slice(project.length + 1),
      }
    : { folder: join(packageRoot, recipesFolder), path: id };
}

/** The path inside the reader's own project. */
export const fileName = (id: string) => locate(id).path;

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

/** Pages only show files of these projects, never a path that leaves them. */
export function recipeFile(id: string): string {
  const { folder, path } = locate(id);
  const file = join(folder, path);
  if (
    !languages[extname(path)] ||
    path.startsWith('..') ||
    path !== relative(folder, file).split(sep).join('/') ||
    realpathSync(file) !== join(realpathSync(folder), path)
  )
    throw new Error(`Unknown recipe file: ${id}`);
  return file;
}

/** The whole file as a Markdown code block. */
export function recipeFence(id: string, meta = ''): string {
  const code = readFileSync(recipeFile(id), 'utf8').trimEnd();
  if (code.includes('```')) throw new Error(`${id} contains a code fence`);
  return ['```' + languages[extname(id)] + meta, code, '```'].join('\n');
}

export function docSource(locale: Locale, slug: string): string {
  return readFileSync(join(packageRoot, docFile(locale, slug)), 'utf8');
}

/** Files a guide shows, in page order. */
export function filesOnPage(locale: Locale, slug: string): string[] {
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

/** Every file of the project that a reader could copy. */
export function recipeProjectFiles(project?: TutorialProject): string[] {
  const prefix = project ? `${project}:` : '';
  const root = locate(prefix).folder;
  const skipped = new Set(['node_modules', '.next', 'next-env.d.ts']);
  const visit = (folder: string): string[] =>
    readdirSync(join(root, folder), { withFileTypes: true }).flatMap(
      (entry) => {
        if (skipped.has(entry.name)) return [];
        const path = folder ? `${folder}/${entry.name}` : entry.name;
        if (entry.isDirectory()) return visit(path);
        return languages[extname(entry.name)] ? [path] : [];
      }
    );
  return visit('')
    .sort()
    .map((path) => prefix + path);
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
          return recipeFence(path, ` file=${fileName(path)}`);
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
