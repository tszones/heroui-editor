import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { version } from '../package.json';
import { StageText } from '../site/components/styles/stage-text.tsx';
import { embedArticle } from '../site/examples/use-reader-article.ts';
import { searchTitles } from '../site/i18n/messages/en/search-titles.ts';
import { searchTitles as zhSearchTitles } from '../site/i18n/messages/zh-CN/search-titles.ts';
import { templateStyles } from '../site/i18n/messages/en/templates.ts';
import { pricingMeta } from '../site/i18n/pricing-meta.ts';
import { structuredData } from '../site/i18n/structured-data.ts';
import { readerArticleEn } from '../site/reader/article.en.ts';

test('sample document headings sit below the page heading', () => {
  const html = renderToStaticMarkup(
    <StageText document={{ heading: 'Sample title', body: ['Words'] }} />
  );
  expect(html).toContain('<h2');
  expect(html).not.toContain('<h1');
});

test('an embedded reader article keeps its h1 until it is embedded', () => {
  expect(JSON.stringify(readerArticleEn)).toContain('"tag":"h1"');
  const embedded = JSON.stringify(embedArticle(readerArticleEn));
  expect(embedded).toContain('"tag":"h2"');
  expect(embedded).not.toContain('"tag":"h1"');
});

test('the homepage structured data names the source and free app', () => {
  const page = structuredData({
    title: 'HeroUI Editor',
    description: 'A React block editor',
    locale: 'en',
    path: '/',
    type: 'website',
  });
  const graph = page['@graph'] as Record<string, unknown>[];
  const source = graph.find((node) => node['@type'] === 'SoftwareSourceCode');
  const app = graph.find((node) => node['@type'] === 'SoftwareApplication');
  expect(source?.sameAs).toEqual([
    'https://github.com/tszones/heroui-editor',
    'https://www.npmjs.com/package/heroui-editor',
  ]);
  expect(app).toMatchObject({
    name: 'heroui-editor',
    alternateName: 'HeroUI Editor',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web browser',
    softwareVersion: version,
  });
  const offers = app?.offers as Record<string, unknown>[];
  expect(offers).toHaveLength(2);
  expect(offers[0]).toMatchObject({
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  });
  expect(offers[1]).toMatchObject({
    '@type': 'Offer',
    name: 'HeroUI Editor Pro',
    price: '29.00',
    priceCurrency: 'USD',
  });
});

test('pricing head copy names the free MIT core and the optional Pro editor', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const { proTitle, proDescription } = pricingMeta[locale];
    expect(proTitle.length).toBeLessThanOrEqual(60);
    expect(proDescription.length).toBeGreaterThanOrEqual(100);
    expect(proDescription.length).toBeLessThanOrEqual(160);
    expect(proDescription).toContain('MIT');
    expect(proDescription).toContain('$29');
  }
});

test('the disambiguation page names both editors in its search title', () => {
  const title = `${searchTitles.docs['heroui-editor-vs-heroui-lexical-editor'].title} | HeroUI Editor`;
  expect(title).toContain('heroui-editor');
  expect(title).toContain('heroui-lexical-editor');
  expect(title.length).toBeLessThanOrEqual(60);
});

test('the alternatives pages keep search titles and descriptions in range', () => {
  for (const slug of [
    'alternatives',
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
  ] as const) {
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

test('the ProseMirror and Lexical migration guides keep search titles and descriptions in range', () => {
  for (const slug of [
    'migrate-prosemirror',
    'migrate-lexical',
    'migrate-wangeditor',
    'migrate-umo',
    'migrate-vditor',
  ] as const) {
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

test('the framework integration guides keep search titles and descriptions in range', () => {
  for (const slug of [
    'nextjs-rich-text-editor',
    'vite-rich-text-editor',
    'remix-rich-text-editor',
    'astro-rich-text-editor',
    'sveltekit-rich-text-editor',
    'nuxt-rich-text-editor',
    'react-rich-text-editor',
    'tailwind-rich-text-editor',
    'vue-rich-text-editor',
    'angular-rich-text-editor',
    'vanilla-js-rich-text-editor',
    'electron-rich-text-editor',
  ] as const) {
    const copy = searchTitles.docs[slug];
    expect(`${copy.title} | HeroUI Editor`.length).toBeLessThanOrEqual(60);
    expect(copy.description.length).toBeGreaterThanOrEqual(100);
    expect(copy.description.length).toBeLessThanOrEqual(160);
    const zh = zhSearchTitles.docs[slug];
    expect(zh.title.length).toBeLessThanOrEqual(30);
    expect(zh.description.length).toBeGreaterThanOrEqual(60);
    expect(zh.description.length).toBeLessThanOrEqual(100);
  }
});

test('the Notion-like editor guide keeps search titles and descriptions in range', () => {
  const copy = searchTitles.docs['build-a-notion-like-editor'];
  expect(`${copy.title} | HeroUI Editor`.length).toBeLessThanOrEqual(60);
  expect(copy.description.length).toBeGreaterThanOrEqual(120);
  expect(copy.description.length).toBeLessThanOrEqual(155);
  const zh = zhSearchTitles.docs['build-a-notion-like-editor'];
  expect(zh.title.length).toBeLessThanOrEqual(30);
  expect(zh.description.length).toBeGreaterThanOrEqual(60);
  expect(zh.description.length).toBeLessThanOrEqual(100);
});

test('the localization guide keeps search titles and descriptions in range', () => {
  const copy = searchTitles.docs.localization;
  expect(`${copy.title} | HeroUI Editor`.length).toBeLessThanOrEqual(60);
  expect(copy.description.length).toBeGreaterThanOrEqual(120);
  expect(copy.description.length).toBeLessThanOrEqual(155);
  const zh = zhSearchTitles.docs.localization;
  expect(zh.title.length).toBeLessThanOrEqual(30);
  expect(zh.description.length).toBeGreaterThanOrEqual(60);
  expect(zh.description.length).toBeLessThanOrEqual(100);
});

test('the FAQ page keeps search titles and descriptions in range', () => {
  const copy = searchTitles.docs.faq;
  expect(`${copy.title} | HeroUI Editor`.length).toBeLessThanOrEqual(60);
  expect(copy.description.length).toBeGreaterThanOrEqual(120);
  expect(copy.description.length).toBeLessThanOrEqual(155);
  const zh = zhSearchTitles.docs.faq;
  expect(zh.title.length).toBeLessThanOrEqual(30);
  expect(zh.description.length).toBeGreaterThanOrEqual(60);
  expect(zh.description.length).toBeLessThanOrEqual(100);
});

test('the accessibility page keeps search titles and descriptions in range', () => {
  const copy = searchTitles.docs.accessibility;
  expect(`${copy.title} | HeroUI Editor`.length).toBeLessThanOrEqual(60);
  expect(copy.description.length).toBeGreaterThanOrEqual(120);
  expect(copy.description.length).toBeLessThanOrEqual(155);
  const zh = zhSearchTitles.docs.accessibility;
  expect(zh.title.length).toBeLessThanOrEqual(30);
  expect(zh.description.length).toBeGreaterThanOrEqual(60);
  expect(zh.description.length).toBeLessThanOrEqual(100);
});

test('the three core pages keep search titles within 60 characters', () => {
  const docs = `${searchTitles.docs.compare.title} | HeroUI Editor`;
  const tests = `${searchTitles.docs['how-we-test'].title} | HeroUI Editor`;
  expect(docs.length).toBeLessThanOrEqual(60);
  expect(tests.length).toBeLessThanOrEqual(60);
  expect(templateStyles.metaTitle.length).toBeLessThanOrEqual(60);
});
