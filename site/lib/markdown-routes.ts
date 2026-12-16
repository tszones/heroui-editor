import { blockCatalog } from './block-catalog.ts';
import { docCatalog } from './doc-catalog.ts';

export const pageRoutes = [
  '/',
  '/pricing',
  '/examples',
  '/blocks',
  ...blockCatalog.map((block) => '/blocks/' + block.id),
  ...docCatalog.map((page) => '/docs/' + page.slug),
];

const aliases = new Map([
  ['/docs', '/docs/introduction'],
  ['/components', '/docs/blocks'],
  ['/playground', '/docs/content-state'],
]);

export const browserRoutes = [...pageRoutes, ...aliases.keys()];

export function pageMarkdown(route: string) {
  const path = aliases.get(route) ?? route;
  if (!pageRoutes.includes(path)) return;
  return path === '/' ? '/index.md' : path + '.md';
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

export function staticHeaders(paths: Iterable<string>) {
  const links = browserRoutes.map(
    (path) => path + '\n  Link: ' + discoveryLinks(path)
  );
  const headers = [...paths]
    .filter((path) => path.endsWith('.md'))
    .map(
      (path) =>
        path +
        '\n  Content-Type: text/markdown; charset=utf-8\n  X-Content-Type-Options: nosniff'
    );
  return [...links, ...headers].join('\n') + '\n';
}
