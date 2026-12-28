/**
 * Writes every public page as its own HTML file, so search engines, link
 * previews and slow phones get the words before any script runs.
 *
 * `vite build` must have written `dist` with a manifest.
 */
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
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
  templates: [
    'pages/templates.tsx',
    // The template stages mount right after hydration; their sheets come with
    // the page instead of as separate requests once each lazy chunk arrives.
    'components/templates/chat-assistant.tsx',
    'components/templates/chat-support.tsx',
    'components/templates/chat-channel.tsx',
    'components/templates/comment-stages.tsx',
    'components/templates/issue-stages.tsx',
    'components/templates/changelog-stages.tsx',
    'components/templates/email-stages.tsx',
  ],
  examples: ['pages/examples.tsx'],
  playground: ['pages/playground.tsx'],
  themes: ['pages/themes.tsx'],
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

/** An example page renders the live example while it is written to HTML. */
function exampleEntries(locale: Locale, path: string): string[] {
  if (!/^\/examples\/[^/]+$/.test(path)) return [];
  const language = locale === 'en' ? 'en' : 'zh-cn';
  return [`components/docs/examples-${language}.ts`];
}

/**
 * CSS chunks of the lazy demos a guide renders while it is written to HTML.
 * A guide that shows a live example also renders the example modules' styles
 * (shared editor rules and their Tailwind classes) on first paint.
 */
function docDemoEntries(locale: Locale, path: string): string[] {
  if (!path.startsWith('/docs/')) return [];
  const file = join(root, docFile(locale, path.slice('/docs/'.length)));
  if (!existsSync(file)) return [];
  const source = readFileSync(file, 'utf8');
  const demos = Object.entries(docDemoComponents)
    .filter(([tag]) => new RegExp(`<${tag}\\b`).test(source))
    .map(([, key]) => key);
  if (demos.length === 0) return [];
  const language = locale === 'en' ? 'en' : 'zh-cn';
  return [...demos, `components/docs/examples-${language}.ts`];
}

function stylesheets(
  manifest: Manifest,
  locale: Locale,
  path: string
): string[] {
  const entries = [
    ...(sectionEntries[path.split('/')[1] ?? ''] ?? []),
    ...exampleEntries(locale, path),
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

/**
 * Route stylesheets are merged per page: the shared component sheets used to
 * arrive as one `<link>` each (19 for /themes), and every extra file repeats
 * the same layer declarations and loses compression across the file boundary.
 * Pages that need the same ordered list share one merged file.
 *
 * The originals stay in `dist`: chunks loaded later ask for them by name, and
 * the preload helper (patched below) skips a file whose merged sheet is already
 * linked, so hydration does not fetch them a second time.
 */
const routeCssLists = new Map<string, string[]>();
const mergedRouteCss = new Map<string, string>();
const coveredBy = new Map<string, string[]>();

function routeCssList(locale: Locale, path: string): string[] {
  const key = `${locale}|${path}`;
  const cached = routeCssLists.get(key);
  if (cached) return cached;
  const files = stylesheets(manifest, locale, path).filter(
    (file) => !template.includes(file)
  );
  routeCssLists.set(key, files);
  return files;
}

function mergeRouteStylesheets(): void {
  const groups = new Map<string, { files: string[]; pages: string[][] }>();
  for (const locale of locales) {
    for (const path of htmlRoutes) {
      const files = routeCssList(locale, path);
      if (files.length < 2) continue;
      const key = files.join('\n');
      if (!groups.has(key)) groups.set(key, { files, pages: [] });
      groups.get(key)!.pages.push([locale, path]);
    }
  }
  for (const { files } of groups.values()) {
    const content = files
      .map((file) => readFileSync(join(dist, file), 'utf8'))
      .join('\n');
    const hash = createHash('sha256').update(content).digest('hex').slice(0, 10);
    const merged = `assets/route-${hash}.css`;
    writeFileSync(join(dist, merged), content);
    mergedRouteCss.set(files.join('\n'), merged);
    for (const file of files) {
      const list = coveredBy.get(file) ?? [];
      list.push(merged);
      coveredBy.set(file, list);
    }
  }
}

function routeLinks(files: string[]): string[] {
  const merged = mergedRouteCss.get(files.join('\n'));
  return merged ? [merged] : files;
}

/** Tells the Vite preload helper which merged sheets already contain a file. */
function coverScript(): string {
  if (coveredBy.size === 0) return '';
  const merged = [...new Set([...coveredBy.values()].flat())];
  const cover = Object.fromEntries(
    [...coveredBy].map(([file, list]) => [
      file,
      list.map((entry) => merged.indexOf(entry)),
    ])
  );
  const map = JSON.stringify({ f: merged, c: cover });
  return `<script>window.__cssCover=${map}</script>`;
}

/**
 * The preload helper inserts a `<link>` for every CSS dependency a dynamic
 * import names. Once a route sheet is merged those files are already on the
 * page under the merged name, so the helper has to skip them instead of
 * downloading and parsing the same rules twice.
 */
function patchPreloadHelper(): void {
  if (coveredBy.size === 0) return;
  const scripts = readdirSync(join(dist, 'assets')).filter((file) =>
    file.endsWith('.js')
  );
  const pattern =
    /const ([A-Za-z_$][\w$]*)=([A-Za-z_$][\w$]*)\.endsWith\("\.css"\),([A-Za-z_$][\w$]*)=\1\?'\[rel="stylesheet"\]':"";if\(document\.querySelector\(`link\[href="\$\{\2\}"\]\$\{\3\}`\)\)return;/;
  let patched = 0;
  for (const name of scripts) {
    const file = join(dist, 'assets', name);
    const code = readFileSync(file, 'utf8');
    if (!pattern.test(code)) continue;
    patched += 1;
    const next = code.replace(pattern, (match, css, href) => {
      return (
        match +
        `if(${css}&&window.__cssCover){const __cc=window.__cssCover,__ci=__cc.c[${href}.slice(1)];` +
        'if(__ci&&__ci.some(__cu=>document.querySelector(\'link[href="/\'+__cc.f[__cu]+\'"]\')))return;}'
      );
    });
    writeFileSync(file, next);
  }
  if (patched === 0) {
    throw new Error(
      'The preload helper was not found in the built chunks; merged route styles would be fetched twice.'
    );
  }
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

// The original SSR route needs HeroUI before its first paint. A direct
// shadcn/ui visit skips the link entirely, including during preloading.
const heroSheets = manifest['ui/hero.ts']?.css ?? [];
if (!heroSheets.length) throw new Error('Missing HeroUI presentation stylesheet');
const initialStyles = heroSheets.map(file => {
  const link = '<link rel="stylesheet" crossorigin href="/' + file + '">';
  return '<script>if(document.documentElement.dataset.library!=="shadcn"){const l=document.createElement("link");l.rel="stylesheet";l.crossOrigin="";l.href="/' + file + '";l.blocking="render";document.head.append(l)}</script><noscript>' + link + '</noscript>';
}).join('');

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
  const links = routeLinks(routeCssList(locale, path))
    .map((file) => `<link rel="stylesheet" crossorigin href="/${file}">`)
    .join('');
  const cover = coverScript();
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
  html = fill(html, '</head>', `${initialStyles}${links}${cover}${preloads}</head>`);
  html = fill(html, appScript, '');
  html = fill(
    html,
    '<div id="root"></div>',
    `<div id="root" data-page="${url}">${body}</div>${lateScript}${product}`
  );
  return { locale, path, html };
}

mergeRouteStylesheets();
patchPreloadHelper();

const pages = await Promise.all(
  locales.flatMap((locale) => htmlRoutes.map((path) => writtenPage(locale, path)))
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
    fill(
      template,
      '<title>HeroUI Editor</title>',
      '<title>HeroUI Editor</title><meta name="robots" content="noindex">'
    ),
    '</head>',
    `${coverScript()}</head>`
  )
);
rmSync(dirname(manifestFile), { recursive: true });
rmSync(serverBuild, { recursive: true });
console.info(`Wrote ${pages.length} pages`);
