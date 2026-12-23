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
import { pageProblems } from '../site/lib/page-check.ts';

const alternatives = [
  'tiptap-alternatives',
  'blocknote-alternatives',
  'quill-alternatives',
  'tinymce-alternatives',
  'ckeditor-alternatives',
  'froala-alternatives',
  'draft-js-alternatives',
  'editorjs-alternatives',
  'slate-alternatives',
  'prosemirror-alternatives',
  'lexical-alternatives',
  'plate-alternatives',
  'wangeditor-alternatives',
  'umo-editor-alternatives',
  'vditor-alternatives',
] as const;

function source(locale: 'en' | 'zh-CN', slug: string) {
  return readFileSync(
    new URL(`../${docFile(locale, slug)}`, import.meta.url),
    'utf8'
  );
}

test('the hub page links every alternatives guide, compare and how we test', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const hub = source(locale, 'alternatives');
    for (const slug of alternatives)
      expect(hub).toContain(`](/docs/${slug})`);
    expect(hub).toContain('](/docs/compare)');
    expect(hub).toContain('](/docs/how-we-test)');
    expect(hub).toContain(
      '](/docs/heroui-editor-vs-heroui-lexical-editor)'
    );
    const links = new Set(
      [...hub.matchAll(/\]\(\/docs\/([a-z0-9-]+)\)/g)].map(([, slug]) => slug)
    );
    expect([...links].sort()).toEqual(
      [
        ...alternatives,
        'compare',
        'how-we-test',
        'heroui-editor-vs-heroui-lexical-editor',
        'migrate-prosemirror',
        'migrate-lexical',
        'migrate-html',
      ].sort()
    );
  }
});

test('every alternatives page and both compare pages link back to the hub', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    for (const slug of [...alternatives, 'compare']) {
      const page = source(locale, slug);
      expect(page).toContain('](/docs/alternatives)');
    }
  }
});

test('every alternatives comparison table names its first column', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    for (const slug of alternatives) {
      const page = source(locale, slug);
      expect(page).not.toMatch(/^\|\s*\|/m);
      expect(page).toContain(locale === 'en' ? '| Feature |' : '| 功能 |');
    }
  }
});

test('the hub is in the catalog, static Markdown, llms.txt and sitemap', () => {
  expect(docCatalog.some(({ slug }) => slug === 'alternatives')).toBe(true);
  const origin = siteOrigin();
  const files = agentFiles(origin);
  const llms = files.get('/llms.txt') ?? '';
  const full = files.get('/llms-full.txt') ?? '';
  const sitemap = files.get('/sitemap.xml') ?? '';
  for (const path of [
    '/docs/alternatives.md',
    '/zh-CN/docs/alternatives.md',
  ]) {
    expect(llms).toContain(origin + path);
    expect(full).toContain(origin + path);
    expect(files.has(path)).toBe(true);
  }
  expect(files.get('/docs/alternatives.md')).toStartWith(
    '# Editor alternatives for React\n'
  );
  expect(files.get('/zh-CN/docs/alternatives.md')).toStartWith(
    '# React 编辑器替代方案\n'
  );
  for (const path of ['/docs/alternatives', '/zh-CN/docs/alternatives']) {
    expect(sitemap).toContain(`<loc>${origin}${path}</loc>`);
  }
  expect(sitemap).toContain(
    `hreflang="zh-CN" href="${origin}/zh-CN/docs/alternatives"`
  );
  expect(sitemap).toContain(
    `hreflang="x-default" href="${origin}/docs/alternatives"`
  );
});

test('the hub pages keep title, canonical, hreflang and JSON-LD in range', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const copy =
      locale === 'en'
        ? searchTitles.docs.alternatives
        : zhSearchTitles.docs.alternatives;
    const title = `${copy.title} | HeroUI Editor`;
    const data = structuredData({
      title,
      description: copy.description,
      locale,
      path: '/docs/alternatives',
      type: 'article',
    });
    const tags = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/docs/alternatives">
        <Seo title={title} description={copy.description} type="article" />
      </SiteI18nProvider>
    );
    const html = `<html lang="${locale}"><head>${tags}<script type="application/ld+json">${JSON.stringify(
      data
    ).replaceAll('<', '\\u003c')}</script></head><h1>Editor alternatives</h1></html>`;
    expect(
      pageProblems([{ locale, path: '/docs/alternatives', html }], () => true)
    ).toEqual([]);
  }
});
