/**
 * Writes every public page as its own HTML file, so search engines, link
 * previews and slow phones get the words before any script runs.
 *
 * `vite build` must have written `dist` with a manifest.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { type Locale, locales, localizePath } from '../site/i18n/config.ts';
import { productPaths, productScript } from '../site/i18n/product-data.ts';
import { structuredData } from '../site/i18n/structured-data.ts';
import { appShellPath, htmlRoutes } from '../site/lib/markdown-routes.ts';
import { docFile } from '../site/lib/doc-file.ts';
import { offerOnSale } from '../site/lib/offer.ts';
import {
  attribute,
  pageProblems,
  plainText,
  type WrittenPage,
} from '../site/lib/page-check.ts';
import { missingContent } from '../site/lib/page-content-check.ts';

type Chunk = {
  file: string;
  name?: string;
  src?: string;
  css?: string[];
  imports?: string[];
};
type Manifest = Record<string, Chunk>;

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const serverBuild = join(root, 'dist-ssr');

/** The lazy part of the app that each section shows first. */
const sectionEntries: Record<string, string[]> = {
  '': ['pages/landing.tsx'],
  docs: ['pages/docs.tsx', 'components/docs/content.tsx'],
  blocks: ['pages/blocks.tsx', 'components/blocks/block-stage.tsx'],
  components: ['pages/components.tsx'],
  templates: ['pages/templates.tsx'],
  examples: ['pages/examples.tsx'],
  playground: ['pages/playground.tsx'],
  themes: ['pages/themes.tsx', 'components/theme-stage/document-scene.tsx'],
  'word-to-markdown': ['pages/word-to-markdown.tsx'],
  pricing: ['pages/pricing.tsx'],
  pro: ['pages/pro.tsx'],
  feedback: ['pages/feedback.tsx'],
  terms: ['pages/legal.tsx'],
  privacy: ['pages/legal.tsx'],
};

/** Locale copy and editor labels load as chunks before the app hydrates. */
function localePreloads(locale: Locale): string[] {
  if (locale === 'en') return [];
  const files = Object.values(manifest)
    .filter(
      (chunk) =>
        chunk.src === `i18n/messages/${locale}/index.ts` ||
        chunk.src?.endsWith(`/src/locales/${locale.toLowerCase()}.ts`)
    )
    .map((chunk) => chunk.file);
  return [...new Set(files)].map(
    (file) => `<link rel="modulepreload" crossorigin href="/${file}">`
  );
}

/** Guides that show a live demo first load its component with a lazy chunk. */
const docDemoComponents: Record<string, string> = {
  BlockGallery: 'components/showcase/block-gallery.tsx',
  DocumentExample: 'components/docs/document-example.tsx',
  MigrateTool: 'components/migrate/migrate-tool.tsx',
  Preview: 'components/docs/preview.tsx',
  RecipeDemo: 'components/docs/recipe-demo.tsx',
  RegistryDemo: 'components/docs/registry-demo.tsx',
};

/** CSS chunks of the lazy demos a guide renders while it is written to HTML. */
function docDemoEntries(locale: Locale, path: string): string[] {
  if (!path.startsWith('/docs/')) return [];
  const file = join(root, docFile(locale, path.slice('/docs/'.length)));
  if (!existsSync(file)) return [];
  const source = readFileSync(file, 'utf8');
  return Object.entries(docDemoComponents)
    .filter(([tag]) => new RegExp(`<${tag}\\b`).test(source))
    .map(([, key]) => key);
}

function stylesheets(
  manifest: Manifest,
  locale: Locale,
  path: string
): string[] {
  const entries = [
    ...(sectionEntries[path.split('/')[1] ?? ''] ?? []),
    ...docDemoEntries(locale, path),
  ];
  const css = new Set<string>();
  const visited = new Set<string>();
  const visit = (key: string) => {
    if (visited.has(key)) return;
    visited.add(key);
    // A chunk shared with another entry is listed under its name instead.
    const name = basename(key, '.tsx');
    const chunk =
      manifest[key] ??
      Object.values(manifest).find((entry) => entry.name === name);
    if (!chunk) throw new Error(`${key} is not a chunk of the site build`);
    for (const next of chunk.imports ?? []) visit(next);
    for (const file of chunk.css ?? []) css.add(file);
  };
  for (const entry of entries) visit(entry);
  return [...css];
}

/** React writes hoisted tags first when the page has no `<head>` of its own. */
function splitHead(markup: string): { head: string; body: string } {
  const head =
    markup.match(
      /^(?:<title>[^<]*<\/title>|<(?:meta|link)\s[^>]*>|<script\s[^>]*><\/script>)+/
    )?.[0] ?? '';
  return { head, body: markup.slice(head.length) };
}

/** Describes the page to search engines in the same words as its head tags. */
function dataScript(head: string, locale: Locale, path: string): string {
  const content = (key: string) => {
    const tag = head.match(
      new RegExp(`<meta (?:name|property)="${key}"[^>]*>`)
    );
    return plainText(attribute(tag?.[0] ?? '', 'content') ?? '');
  };
  const json = JSON.stringify(
    structuredData({
      title: content('og:title'),
      description: content('description'),
      type: content('og:type') === 'article' ? 'article' : 'website',
      locale,
      path,
    })
  );
  // `<` in page copy would close the script element early.
  return `<script type="application/ld+json">${json.replaceAll('<', '\\u003c')}</script>`;
}

function fill(template: string, from: string, to: string): string {
  if (!template.includes(from)) throw new Error(`index.html has no ${from}`);
  return template.replace(from, () => to);
}

function write(path: string, html: string): void {
  const file = join(dist, path === '/' ? 'index.html' : `${path}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// Development React adds checks and markers the pages do not need.
Object.assign(process.env, { NODE_ENV: 'production' });

await build({
  configFile: join(root, 'vite.config.ts'),
  build: { ssr: 'entry-server.tsx', outDir: serverBuild, emptyOutDir: true },
});

const template = readFileSync(join(dist, 'index.html'), 'utf8');
const manifestFile = join(dist, '.vite/manifest.json');
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as Manifest;
const { renderPage } = (await import(join(serverBuild, 'entry-server.js'))) as {
  renderPage: (path: string) => Promise<string>;
};

const appScript =
  template.match(/<script type="module"[^>]*><\/script>/)?.[0] ?? '';
/**
 * The words are already in the page, so the app must not compete with the
 * stylesheet for a slow connection. An inline script waits for the styles.
 */
const lateScript = `<script>document.body.append(Object.assign(document.createElement('script'),{type:'module',crossOrigin:'',src:'${attribute(appScript, 'src')}'}))</script>`;

async function writtenPage(locale: Locale, path: string): Promise<WrittenPage> {
  const url = localizePath(locale, path);
  const { head, body } = splitHead(await renderPage(url));
  const links = stylesheets(manifest, locale, path)
    .filter((file) => !template.includes(file))
    .map((file) => `<link rel="stylesheet" crossorigin href="/${file}">`)
    .join('');
  const preloads = localePreloads(locale).join('');
  const data = dataScript(head, locale, path);
  // Last in the page: the Worker looks up the checkout switch when it gets here.
  const productPath = productPaths.find((candidate) => candidate === path);
  const product =
    offerOnSale && productPath
      ? productScript(offerOnSale, locale, productPath)
      : '';
  let html = fill(template, '<html lang="en"', `<html lang="${locale}"`);
  html = fill(html, '<title>HeroUI Editor</title>', head + data);
  // After the site stylesheet, in the order the app itself would add them.
  html = fill(html, '</head>', `${links}${preloads}</head>`);
  html = fill(html, appScript, '');
  html = fill(
    html,
    '<div id="root"></div>',
    `<div id="root" data-page="${url}">${body}</div>${lateScript}${product}`
  );
  return { locale, path, html };
}

const pages = await Promise.all(
  locales.flatMap((locale) =>
    htmlRoutes.map((path) => writtenPage(locale, path))
  )
);

/** Guides and components promise assistants the same words as their `.md`. */
function contentProblems({ locale, path, html }: WrittenPage): string[] {
  if (!/^\/(?:docs\/|components$)/.test(path)) return [];
  const url = localizePath(locale, path);
  const markdown = readFileSync(join(dist, `${url}.md`), 'utf8');
  return missingContent(markdown, html).map(
    (line) => `${url}: only in the .md version: ${line}`
  );
}

const problems = [
  ...pageProblems(pages, (path) => existsSync(join(dist, path))),
  ...pages.flatMap(contentProblems),
];
if (problems.length > 0) {
  console.error(problems.join('\n'));
  throw new Error(`${problems.length} problems in the written pages`);
}

for (const { locale, path, html } of pages)
  write(localizePath(locale, path), html);
write(
  appShellPath,
  fill(
    template,
    '<title>HeroUI Editor</title>',
    '<title>HeroUI Editor</title><meta name="robots" content="noindex">'
  )
);
rmSync(dirname(manifestFile), { recursive: true });
rmSync(serverBuild, { recursive: true });
console.info(`Wrote ${pages.length} pages`);
