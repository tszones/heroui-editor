import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { searchTitles } from '../site/i18n/messages/en/search-titles.ts';
import { searchTitles as zhSearchTitles } from '../site/i18n/messages/zh-CN/search-titles.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { Seo } from '../site/i18n/seo.tsx';
import { structuredData } from '../site/i18n/structured-data.ts';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { docFile } from '../site/lib/doc-file.ts';
import { docIcons } from '../site/lib/doc-icons.ts';
import { pageProblems } from '../site/lib/page-check.ts';

function source(locale: 'en' | 'zh-CN', slug: string) {
  return readFileSync(
    new URL(`../${docFile(locale, slug)}`, import.meta.url),
    'utf8'
  );
}

test('the HTML migration guide is in the catalog with an icon and both locales', () => {
  expect(docCatalog.some(({ slug }) => slug === 'migrate-html')).toBe(true);
  expect(docIcons['migrate-html']).toBeDefined();
  for (const locale of ['en', 'zh-CN'] as const) {
    const page = source(locale, 'migrate-html');
    expect(page).toContain('importHtml');
    expect(page).toMatch(locale === 'en' ? /December 24, 2026/ : /2026 年 12 月 24 日/);
  }
});

test('the HTML migration guide keeps search titles and descriptions in range', () => {
  const copy = searchTitles.docs['migrate-html'];
  expect(`${copy.title} | HeroUI Editor`.length).toBeLessThanOrEqual(60);
  expect(copy.description.length).toBeGreaterThanOrEqual(100);
  expect(copy.description.length).toBeLessThanOrEqual(160);
  const zh = zhSearchTitles.docs['migrate-html'];
  expect(zh.title.length).toBeLessThanOrEqual(30);
  expect(zh.description.length).toBeGreaterThanOrEqual(60);
  expect(zh.description.length).toBeLessThanOrEqual(100);
});

test('the HTML migration guide is in static Markdown, llms.txt and sitemap', () => {
  const origin = siteOrigin();
  const files = agentFiles(origin);
  const llms = files.get('/llms.txt') ?? '';
  const sitemap = files.get('/sitemap.xml') ?? '';
  const en = docCatalog.find(({ slug }) => slug === 'migrate-html');
  expect(en).toBeDefined();
  for (const path of ['/docs/migrate-html.md', '/zh-CN/docs/migrate-html.md']) {
    expect(llms).toContain(origin + path);
    expect(files.has(path)).toBe(true);
  }
  expect(files.get('/docs/migrate-html.md')).toStartWith(
    `# ${en?.title ?? ''}\n`
  );
  expect(files.get('/zh-CN/docs/migrate-html.md')).toStartWith(
    '# 从 TinyMCE、CKEditor、Froala（HTML 内容）迁移到 heroui-editor\n'
  );
  for (const path of ['/docs/migrate-html', '/zh-CN/docs/migrate-html']) {
    expect(sitemap).toContain(`<loc>${origin}${path}</loc>`);
  }
  expect(sitemap).toContain(
    `hreflang="zh-CN" href="${origin}/zh-CN/docs/migrate-html"`
  );
  expect(sitemap).toContain(
    `hreflang="x-default" href="${origin}/docs/migrate-html"`
  );
});

test('the HTML migration guide keeps title, canonical, hreflang and JSON-LD in range', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const copy =
      locale === 'en'
        ? searchTitles.docs['migrate-html']
        : zhSearchTitles.docs['migrate-html'];
    const title = `${copy.title} | HeroUI Editor`;
    const data = structuredData({
      title,
      description: copy.description,
      locale,
      path: '/docs/migrate-html',
      type: 'article',
    });
    const graph = data['@graph'] as Record<string, unknown>[];
    expect(graph.find((node) => node['@type'] === 'TechArticle')).toBeDefined();
    expect(
      graph.find((node) => node['@type'] === 'BreadcrumbList')
    ).toBeDefined();
    const tags = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/docs/migrate-html">
        <Seo title={title} description={copy.description} type="article" />
      </SiteI18nProvider>
    );
    const html = `<html lang="${locale}"><head>${tags}<script type="application/ld+json">${JSON.stringify(
      data
    ).replaceAll('<', '\\u003c')}</script></head><h1>Migrating from HTML</h1></html>`;
    expect(
      pageProblems(
        [{ locale, path: '/docs/migrate-html', html }],
        () => true
      )
    ).toEqual([]);
  }
});

test('the alternatives pages link the HTML migration guide in both locales', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    for (const slug of [
      'tinymce-alternatives',
      'ckeditor-alternatives',
      'froala-alternatives',
      'alternatives',
      'compare',
    ]) {
      expect(source(locale, slug)).toContain('](/docs/migrate-html)');
    }
  }
});
