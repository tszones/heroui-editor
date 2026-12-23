import { type Locale, locales, localizePath } from '../i18n/config.ts';
import { PUBLIC_SITE_ORIGIN } from './site-origin.ts';

export type WrittenPage = { locale: Locale; path: string; html: string };

export function attribute(tag: string, name: string): string | undefined {
  return tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1];
}

/** The text of an attribute or title, without HTML escapes. */
export function plainText(html: string): string {
  return html
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
}

/** `content` of the only `<meta>` with this name, or a problem to report. */
function meta(head: string, key: string, problems: string[]): string {
  const found = [...head.matchAll(/<meta\s[^>]*>/g)]
    .map(([tag]) => tag)
    .filter(
      (tag) =>
        attribute(tag, 'name') === key || attribute(tag, 'property') === key
    );
  const value = found[0] ? (attribute(found[0], 'content') ?? '') : '';
  if (found.length !== 1) problems.push(`${found.length} × ${key}`);
  else if (!value.trim()) problems.push(`empty ${key}`);
  return value;
}

function linkProblems(head: string, { locale, path }: WrittenPage): string[] {
  const links = [...head.matchAll(/<link\s[^>]*>/g)].map(([tag]) => tag);
  const expected = [
    ['canonical', undefined, localizePath(locale, path)],
    ...locales.map(
      (target) => ['alternate', target, localizePath(target, path)] as const
    ),
    ['alternate', 'x-default', localizePath('en', path)],
  ] as const;
  return expected.flatMap(([rel, language, target]) => {
    const found = links.filter(
      (tag) =>
        attribute(tag, 'rel') === rel &&
        attribute(tag, 'hreflang') === language &&
        !attribute(tag, 'type')
    );
    return found.length === 1 &&
      attribute(found[0] ?? '', 'href') === PUBLIC_SITE_ORIGIN + target
      ? []
      : [`${rel} ${language ?? ''} does not point at ${target}`];
  });
}

function dataProblems(html: string): string[] {
  const scripts = [
    ...html.matchAll(
      /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
    ),
  ];
  if (scripts.length === 0) return ['no structured data'];
  const seen = new Set<string>();
  return scripts.flatMap(([, source = '']) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(source);
    } catch {
      return ['structured data is not valid JSON'];
    }
    const nodes = Array.isArray(parsed)
      ? parsed
      : ((parsed as Record<string, unknown> | null)?.['@graph'] ?? [parsed]);
    if (!Array.isArray(nodes)) return ['structured data has no nodes'];
    const types = nodes
      .map((node) =>
        node && typeof node === 'object'
          ? (node as Record<string, unknown>)['@type']
          : undefined
      )
      .filter((type): type is string => typeof type === 'string');
    return types.flatMap((type) => {
      if (seen.has(type)) return [`duplicate ${type} structured data`];
      seen.add(type);
      return [];
    });
  });
}

/**
 * Statistics and the like start from our own code. In the page itself they run
 * first, before the address is cleaned and before `?stats=off` is read.
 */
function scriptProblems(html: string): string[] {
  return [...html.matchAll(/<(?:script|link)\s[^>]*>/g)].flatMap(([tag]) => {
    const address = attribute(tag, 'src') ?? attribute(tag, 'href') ?? '';
    const foreign = /^(?:https?:)?\/\//.test(address);
    const script =
      tag.startsWith('<script') || attribute(tag, 'as') === 'script';
    return foreign && script ? [`loads ${address} before our own code`] : [];
  });
}

/**
 * What search engines and link previews need from every page. `hasFile` tells
 * whether a site path such as `/share/docs-en.png` exists in the build.
 */
export function pageProblems(
  pages: readonly WrittenPage[],
  hasFile: (path: string) => boolean
): string[] {
  const seen = new Map<string, string>();
  return pages.flatMap((page) => {
    const url = localizePath(page.locale, page.path);
    const head = page.html.slice(0, page.html.indexOf('</head>'));
    const problems: string[] = [];
    const titles = [...head.matchAll(/<title>([^<]*)<\/title>/g)];
    const title = titles[0]?.[1]?.trim() ?? '';
    if (titles.length !== 1 || !title) problems.push('needs one title');
    const description = meta(head, 'description', problems);
    for (const [kind, text] of Object.entries({ title, description })) {
      const other = seen.get(`${kind}:${text}`);
      if (text && other) problems.push(`same ${kind} as ${other}`);
      seen.set(`${kind}:${text}`, url);
    }
    for (const key of ['og:title', 'og:description', 'twitter:card'])
      meta(head, key, problems);
    const image = meta(head, 'og:image', problems);
    if (image && !hasFile(image.replace(PUBLIC_SITE_ORIGIN, '')))
      problems.push(`share image ${image} does not exist`);
    if (!page.html.includes(`<html lang="${page.locale}"`))
      problems.push('wrong page language');
    if (!/<h1[\s>]/.test(page.html)) problems.push('no main heading');
    problems.push(
      ...linkProblems(head, page),
      ...dataProblems(page.html),
      ...scriptProblems(page.html)
    );
    return problems.map((problem) => `${url}: ${problem}`);
  });
}
