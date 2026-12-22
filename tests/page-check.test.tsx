import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { UmamiAnalytics } from '../site/components/umami-analytics.tsx';
import { type Locale, locales } from '../site/i18n/config.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { Seo, type SeoProps } from '../site/i18n/seo.tsx';
import {
  appOnlyRoutes,
  htmlRoutes,
  redirectRoutes,
} from '../site/lib/markdown-routes.ts';
import { offerOnSale } from '../site/lib/offer.ts';
import { pageProblems, type WrittenPage } from '../site/lib/page-check.ts';
import { shareImageKinds, shareImagePath } from '../site/lib/share-image.ts';

function page(
  path: string,
  seo: Partial<SeoProps> = {},
  locale: Locale = 'en'
): WrittenPage {
  const tags = renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Seo title={`Title ${path}`} description={`About ${path}`} {...seo} />
    </SiteI18nProvider>
  );
  const html = `<html lang="${locale}"><head>${tags}<script type="application/ld+json">{}</script></head><h1>Page</h1></html>`;
  return { locale, path, html };
}

test('a complete page has no problems in either language', () => {
  expect(pageProblems([page('/docs/blocks')], () => true)).toEqual([]);
  expect(pageProblems([page('/', {}, 'zh-CN')], () => true)).toEqual([]);
});

test('a missing title, description, share image or page tags is reported', () => {
  const report = (written: WrittenPage, hasFile = true) =>
    pageProblems([written], () => hasFile).join('\n');
  expect(report(page('/a', { title: '' }))).toContain('/a: needs one title');
  expect(report(page('/a', { description: '' }))).toContain(
    'empty description'
  );
  expect(report(page('/a'), false)).toContain('share image');
  const bare = '<html lang="en"><head><title>A</title></head></html>';
  const problems = report({ locale: 'en', path: '/a', html: bare });
  for (const expected of ['og:image', 'canonical', 'structured', 'heading'])
    expect(problems).toContain(expected);
});

test('the statistics script stays out of a written page', () => {
  const address = 'https://umami.example.test/script.js';
  const withScript = (visitor?: boolean) => {
    const script = renderToStaticMarkup(
      <UmamiAnalytics
        production
        visitor={visitor}
        scriptUrl={address}
        websiteId="fixture-website-id"
      />
    );
    const written = page('/a');
    const html = written.html.replace('</head>', `${script}</head>`);
    return { ...written, html };
  };
  // What the build writes, and what it refuses to write.
  expect(withScript().html).not.toContain(address);
  expect(pageProblems([withScript()], () => true)).toEqual([]);
  expect(pageProblems([withScript(true)], () => true)).toEqual([
    `/a: loads ${address} before our own code`,
  ]);
});

test('two pages cannot share a title or description', () => {
  const same = { title: 'Same', description: 'Same text' };
  const problems = pageProblems(
    [page('/a', same), page('/b', same)],
    () => true
  );
  expect(problems).toEqual([
    '/b: same title as /a',
    '/b: same description as /a',
  ]);
});

test('every route in the app is written as a page, redirected or app-only', () => {
  const app = readFileSync(new URL('../site/app.tsx', import.meta.url), 'utf8');
  const known = [...htmlRoutes, ...redirectRoutes.keys(), ...appOnlyRoutes];
  // The product page exists only while its product is on sale.
  if (!offerOnSale) known.push('/pro');
  const paths = [...app.matchAll(/<Route path="([^"]+)"/g)].map(
    ([, path]) => path ?? ''
  );
  expect(paths.length).toBeGreaterThan(10);
  for (const path of paths) {
    const base = path.replace(/\/:.*$/, '') || '/';
    expect(
      known.some((route) => route === base || route.startsWith(`${base}/`))
    ).toBe(true);
  }
});

test('every page type has a share image in each language at the declared size', () => {
  for (const kind of shareImageKinds)
    for (const locale of locales) {
      const png = readFileSync(
        new URL(
          `../site/public${shareImagePath(kind, locale)}`,
          import.meta.url
        )
      );
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
      expect(png.length).toBeLessThan(600_000);
    }
});
