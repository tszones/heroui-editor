import { locales, localizePath } from '../i18n/config.ts';
import { freeBlocks, retiredBlocks } from './block-catalog.ts';
import { docCatalog } from './doc-catalog.ts';
import { exampleCatalog } from './example-catalog.ts';
import { offerOnSale } from './offer.ts';

export const pageRoutes = [
  '/',
  '/pricing',
  '/components',
  '/templates',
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

// Public pages with HTML and sitemap entries, without a Markdown version. The
// product page joins them once its product is on sale.
export const plainRoutes = [
  '/themes',
  '/word-to-markdown',
  '/feedback',
  '/terms',
  '/privacy',
  ...(offerOnSale ? ['/pro'] : []),
];

/** Addresses that only point at another page. */
export const redirectRoutes = new Map([...aliases]);

/** Every page the build writes as its own HTML file, without locale prefix. */
export const htmlRoutes = [
  ...pageRoutes.filter((route) => !redirectRoutes.has(route)),
  ...exampleDetailRoutes,
  ...plainRoutes,
];

/** The empty page that starts the app for `appOnlyRoutes`. */
export const appShellPath = '/app';

/** Old addresses that still open, without Markdown, sitemap or search. */
export const retiredRoutes = [
  '/blocks',
  ...retiredBlocks.map((block) => '/blocks/' + block.id),
];

// Account pages depend on the visitor, and retired pages are only for people
// who still have the address. Both are drawn in the browser: they need
// `_redirects` rules to the app shell, but no Markdown alternate,
// `_headers` Link rule or sitemap entry.
export const appOnlyRoutes = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/confirm-email',
  '/account',
  '/purchases',
  '/buy',
  '/cli',
  '/admin',
  ...retiredRoutes,
];

/**
 * Cloudflare serves `/docs/blocks` from `docs/blocks.html` by itself. A rule
 * for such a page would win over the file, so only the other cases are listed.
 */
export function redirectRules(): string {
  const rules = locales.flatMap((locale) => {
    const at = (route: string) => localizePath(locale, route);
    return [
      ...htmlRoutes
        .map(at)
        .filter((route) => route !== '/')
        .map((route) => `${route}/ ${route} 301`),
      ...[...redirectRoutes].flatMap(([from, to]) => [
        `${at(from)} ${at(to)} 301`,
        `${at(from)}/ ${at(to)} 301`,
      ]),
      ...appOnlyRoutes.flatMap((route) => [
        `${at(route)} ${appShellPath} 200`,
        `${at(route)}/ ${at(route)} 301`,
      ]),
      ...retiredRoutes.map(
        (route) => `${at(route)}.md ${at('/examples.md')} 301`
      ),
    ];
  });
  return rules.join('\n') + '\n';
}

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

function linkHeader(markdown: string) {
  return (
    '<' +
    markdown +
    '>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"'
  );
}

export function discoveryLinks(route: string) {
  const markdown = pageMarkdown(route);
  return markdown && linkHeader(markdown);
}

/** Sent with every static response. The site has no reason to be framed. */
const siteHeaders = [
  "Content-Security-Policy: frame-ancestors 'self'; base-uri 'self'; form-action 'self' https://lists.tszones.com; object-src 'none'",
  'Referrer-Policy: strict-origin-when-cross-origin',
  'Strict-Transport-Security: max-age=31536000',
  'X-Content-Type-Options: nosniff',
];

/**
 * File names in `/assets` carry a hash of the content, so a name never changes
 * meaning. These rules only reach files that exist: the Worker answers for a
 * missing one, and that answer must stay out of the caches.
 */
const hashedFiles =
  '/assets/*\n  Cache-Control: public, max-age=31536000, immutable';

/** Tools in browsers read the source registry from other origins too. */
const registryHeaders = '/r/*\n  Access-Control-Allow-Origin: *';

/** Cloudflare Workers Static Assets allows at most 100 top-level rules. */
export const maxHeaderRules = 100;

const contentTypeByExtension = [
  ['md', 'text/markdown'],
  ['txt', 'text/plain'],
  ['json', 'application/json'],
  ['xml', 'application/xml'],
] as const;

const isGuide = (route: string) => /\/docs\/[^/]+$/.test(route);

/**
 * All guides of a language share one rule: `:page` is any one path segment.
 * That includes `page.md`, so a second rule takes the header away again. It
 * comes later in the file and in the alphabet, whichever order the host uses.
 */
const guideRules = locales.flatMap((locale) => {
  const guide = localizePath(locale, '/docs/:page');
  return [
    `${guide}\n  Link: ${linkHeader(guide + '.md')}`,
    `${guide}.md\n  ! Link`,
  ];
});

export function staticHeaders(paths: Iterable<string>) {
  const links = browserRoutes
    .filter((route) => !isGuide(route))
    .map((route) => `${route}\n  Link: ${discoveryLinks(route)}`)
    .concat(guideRules);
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
  const rules = [
    '/*\n  ' + siteHeaders.join('\n  '),
    hashedFiles,
    registryHeaders,
    ...links,
    ...content,
  ];
  if (rules.length > maxHeaderRules)
    throw new Error(
      `Generated ${rules.length} _headers rules, exceeding Cloudflare's limit of ${maxHeaderRules}`
    );
  return rules.join('\n') + '\n';
}
