import { locales, localizePath } from '../i18n/config.ts';
import { freeBlocks, retiredBlocks } from './block-catalog.ts';
import { docCatalog } from './doc-catalog.ts';
import { exampleCatalog } from './example-catalog.ts';
import { offerOnSale } from './offer.ts';

export const pageRoutes = [
  '/',
  '/pricing',
  '/components',
  '/examples',
  '/playground',
  ...freeBlocks.map((block) => '/blocks/' + block.id),
  ...docCatalog.map((page) => '/docs/' + page.slug),
];

// Example detail pages have static Markdown resources, but are omitted from
// `browserRoutes` because per-route `_headers` Link rules share Cloudflare's
// 100-rule budget with the rest of the site.
export const exampleDetailRoutes = exampleCatalog.map(
  (entry) => '/examples/' + entry.id
);
const exampleDetailSet = new Set(exampleDetailRoutes);

const aliases = new Map([['/docs', '/docs/introduction']]);

export const browserRoutes = [
  ...pageRoutes,
  ...aliases.keys(),
  ...locales.flatMap((locale) =>
    locale === 'en'
      ? []
      : [...pageRoutes, ...aliases.keys()].map((route) =>
          localizePath(locale, route)
        )
  ),
];

// These have HTML routes and sitemap entries, without Markdown. The product
// page joins them once its product is on sale.
export const htmlOnlyRoutes = [
  '/terms',
  '/privacy',
  ...(offerOnSale ? ['/pro'] : []),
];

/** Old addresses that still open, without Markdown, sitemap or search. */
export const retiredRoutes = [
  '/blocks',
  ...retiredBlocks.map((block) => '/blocks/' + block.id),
];

// Browser-only SPA routes that render app UI instead of Markdown docs. They
// need index.html fallback rules in `_redirects`, but no Markdown alternate,
// `_headers` Link rule or sitemap entry.
export const appOnlyRoutes = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/confirm-email',
  '/account',
  '/purchases',
  '/cli',
  '/admin',
  '/themes',
  '/feedback',
  ...retiredRoutes,
];

export function localizedPageRoutes(locale: (typeof locales)[number]) {
  return pageRoutes.map((route) => localizePath(locale, route));
}

export function pageMarkdown(route: string) {
  const localePrefix = locales
    .filter((locale) => locale !== 'en')
    .find(
      (locale) => route === '/' + locale || route.startsWith('/' + locale + '/')
    );
  const prefix = localePrefix ? '/' + localePrefix : '';
  const unprefixed = prefix ? route.slice(prefix.length) || '/' : route;
  const path = aliases.get(unprefixed) ?? unprefixed;
  if (!pageRoutes.includes(path) && !exampleDetailSet.has(path)) return;
  const markdown = path === '/' ? '/index.md' : path + '.md';
  return prefix + markdown;
}

export function discoveryLinks(route: string) {
  const markdown = pageMarkdown(route);
  if (!markdown) return;
  return (
    '<' +
    markdown +
    '>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"'
  );
}

/** Sent with every static response. The site has no reason to be framed. */
const siteHeaders = [
  "Content-Security-Policy: frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
  'Referrer-Policy: strict-origin-when-cross-origin',
  'Strict-Transport-Security: max-age=31536000',
  'X-Content-Type-Options: nosniff',
];

/** Cloudflare Workers Static Assets allows at most 100 top-level rules. */
export const maxHeaderRules = 100;

const contentTypeByExtension = [
  ['md', 'text/markdown'],
  ['txt', 'text/plain'],
  ['json', 'application/json'],
  ['xml', 'application/xml'],
] as const;

export function staticHeaders(paths: Iterable<string>) {
  const links = browserRoutes.map(
    (path) => path + '\n  Link: ' + discoveryLinks(path)
  );
  const extensions = new Set(
    [...paths].flatMap((path) => {
      const extension = path.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
      return extension ? [extension] : [];
    })
  );
  // A single splat pattern handles every resource with the same extension.
  // Never use a path-prefix wildcard like `/docs/*` here: it would also match
  // HTML routes and turn them into Markdown responses.
  const content = contentTypeByExtension
    .filter(([extension]) => extensions.has(extension))
    .map(
      ([extension, type]) =>
        `/*.${extension}\n  Content-Type: ${type}; charset=utf-8`
    );
  // Cloudflare joins a header set by two matching rules, so each name is only
  // written once per path.
  const rules = ['/*\n  ' + siteHeaders.join('\n  '), ...links, ...content];
  if (rules.length > maxHeaderRules)
    throw new Error(
      `Generated ${rules.length} _headers rules, exceeding Cloudflare's limit of ${maxHeaderRules}`
    );
  return rules.join('\n') + '\n';
}
