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

const guides = [
  {
    slug: 'migrate-wangeditor',
    enTitle: 'Migrating from wangEditor to HeroUI Editor',
    zhTitle: '从 wangEditor 迁移',
    alternatives: 'wangeditor-alternatives',
    apis: ['importHtml', 'editor.children', 'getHtml'],
  },
  {
    slug: 'migrate-umo',
    enTitle: 'Migrating from Umo Editor to HeroUI Editor',
    zhTitle: '从 Umo Editor 迁移',
    alternatives: 'umo-editor-alternatives',
    apis: ['fromTiptap', 'getJSON', 'notes'],
  },
  {
    slug: 'migrate-vditor',
    enTitle: 'Migrating from Vditor to HeroUI Editor',
    zhTitle: '从 Vditor 迁移',
    alternatives: 'vditor-alternatives',
    apis: ['importMarkdown', 'getValue', 'frontMatter'],
  },
] as const;

function source(locale: 'en' | 'zh-CN', slug: string) {
  return readFileSync(
    new URL(`../${docFile(locale, slug)}`, import.meta.url),
    'utf8'
  );
}

test('the wangEditor, Umo and Vditor migration guides are in the catalog with icons', () => {
  for (const { slug, apis } of guides) {
    expect(docCatalog.some(({ slug: entry }) => entry === slug)).toBe(true);
    expect(docIcons[slug]).toBeDefined();
    for (const locale of ['en', 'zh-CN'] as const) {
      const page = source(locale, slug);
      for (const api of apis) expect(page).toContain(api);
      expect(page).toMatch(
        locale === 'en' ? /December 24, 2026/ : /2026 年 12 月 24 日/
      );
    }
  }
});

test('the new migration guides keep search titles and descriptions in range', () => {
  for (const { slug } of guides) {
    const copy = searchTitles.docs[slug];
    expect(`${copy.title} | HeroUI Editor`.length).toBeLessThanOrEqual(60);
    expect(copy.description.length).toBeGreaterThanOrEqual(120);
    expect(copy.description.length).toBeLessThanOrEqual(155);
    const zh = zhSearchTitles.docs[slug];
    expect(zh.title.length).toBeLessThanOrEqual(30);
    expect(zh.description.length).toBeGreaterThanOrEqual(60);
    expect(zh.description.length).toBeLessThanOrEqual(100);
  }
});

test('the new migration guides are in static Markdown, llms.txt and sitemap', () => {
  const origin = siteOrigin();
  const files = agentFiles(origin);
  const llms = files.get('/llms.txt') ?? '';
  const sitemap = files.get('/sitemap.xml') ?? '';
  for (const { slug, enTitle, zhTitle } of guides) {
    for (const path of [`/docs/${slug}.md`, `/zh-CN/docs/${slug}.md`]) {
      expect(llms).toContain(origin + path);
      expect(files.has(path)).toBe(true);
    }
    expect(files.get(`/docs/${slug}.md`)).toStartWith(`# ${enTitle}\n`);
    expect(files.get(`/zh-CN/docs/${slug}.md`)).toStartWith(`# ${zhTitle}\n`);
    for (const path of [`/docs/${slug}`, `/zh-CN/docs/${slug}`]) {
      expect(sitemap).toContain(`<loc>${origin}${path}</loc>`);
    }
    expect(sitemap).toContain(
      `hreflang="zh-CN" href="${origin}/zh-CN/docs/${slug}"`
    );
    expect(sitemap).toContain(
      `hreflang="x-default" href="${origin}/docs/${slug}"`
    );
  }
});

test('the new migration guides keep title, canonical, hreflang and JSON-LD in range', () => {
  for (const { slug, enTitle } of guides) {
    for (const locale of ['en', 'zh-CN'] as const) {
      const copy =
        locale === 'en'
          ? searchTitles.docs[slug]
          : zhSearchTitles.docs[slug];
      const title = `${copy.title} | HeroUI Editor`;
      const data = structuredData({
        title,
        description: copy.description,
        locale,
        path: `/docs/${slug}`,
        type: 'article',
      });
      const graph = data['@graph'] as Record<string, unknown>[];
      expect(graph.find((node) => node['@type'] === 'TechArticle')).toBeDefined();
      expect(
        graph.find((node) => node['@type'] === 'BreadcrumbList')
      ).toBeDefined();
      const tags = renderToStaticMarkup(
        <SiteI18nProvider locale={locale} path={`/docs/${slug}`}>
          <Seo title={title} description={copy.description} type="article" />
        </SiteI18nProvider>
      );
      const html = `<html lang="${locale}"><head>${tags}<script type="application/ld+json">${JSON.stringify(
        data
      ).replaceAll('<', '\\u003c')}</script></head><h1>${enTitle}</h1></html>`;
      expect(
        pageProblems([{ locale, path: `/docs/${slug}`, html }], () => true)
      ).toEqual([]);
    }
  }
});

test('each new migration guide links its alternatives page, HTML and Tiptap guides and the hub', () => {
  for (const { slug, alternatives } of guides) {
    for (const locale of ['en', 'zh-CN'] as const) {
      const page = source(locale, slug);
      expect(page).toContain(`](/docs/${alternatives})`);
      expect(page).toContain('](/docs/migrate-html)');
      expect(page).toContain('](/docs/migrate-tiptap)');
      expect(page).toContain('](/docs/alternatives)');
      expect(page).toContain('](/docs/content-state#save-json)');
    }
  }
});
