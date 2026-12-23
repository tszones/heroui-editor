import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { ClosingSection } from '../site/components/landing/closing-section.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { docFile } from '../site/lib/doc-file.ts';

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

const guides = [
  'nextjs-rich-text-editor',
  'vite-rich-text-editor',
  'remix-rich-text-editor',
  'astro-rich-text-editor',
  'sveltekit-rich-text-editor',
  'nuxt-rich-text-editor',
  'vue-rich-text-editor',
  'angular-rich-text-editor',
  'react-rich-text-editor',
  'tailwind-rich-text-editor',
] as const;

const keyPages = [
  ...alternatives,
  'alternatives',
  ...guides,
  'heroui-editor-vs-heroui-lexical-editor',
  'compare',
  'how-we-test',
] as const;

function source(locale: 'en' | 'zh-CN', slug: string) {
  return readFileSync(
    new URL(`../${docFile(locale, slug)}`, import.meta.url),
    'utf8'
  );
}

function docLinks(text: string) {
  return new Set(
    [...text.matchAll(/\]\((\/docs\/[a-z0-9-]+)\)/g)].map(([, href]) =>
      href.slice('/docs/'.length)
    )
  );
}

test('the catalog keeps every new page in the docs sidebar', () => {
  const slugs = new Set(docCatalog.map(({ slug }) => slug));
  for (const slug of keyPages) expect(slugs.has(slug)).toBe(true);
});

test('installation, quick start and editor point at the framework guides and hub', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    for (const slug of ['installation', 'quick-start', 'editor']) {
      const links = docLinks(source(locale, slug));
      expect(links.has('alternatives')).toBe(true);
      expect(guides.filter((guide) => links.has(guide)).length).toBeGreaterThanOrEqual(2);
    }
  }
});

test('every integration guide links to the hub, compare and three other guides', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    for (const slug of guides) {
      const links = docLinks(source(locale, slug));
      expect(links.has('alternatives')).toBe(true);
      expect(links.has('compare')).toBe(true);
      expect(
        guides.filter((guide) => guide !== slug && links.has(guide)).length
      ).toBeGreaterThanOrEqual(3);
    }
  }
});

test('the homepage links to alternatives, compare and how we test', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = renderToStaticMarkup(
      <Router ssrPath="/">
        <SiteI18nProvider locale={locale} path="/">
          <ClosingSection />
        </SiteI18nProvider>
      </Router>
    );
    for (const slug of ['alternatives', 'compare', 'how-we-test'])
      expect(html).toContain(`href="/docs/${slug}"`);
  }
});

test('the hub, compare and disambiguation pages link to each other', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const hub = docLinks(source(locale, 'alternatives'));
    expect(hub.has('compare')).toBe(true);
    expect(hub.has('how-we-test')).toBe(true);
    expect(hub.has('heroui-editor-vs-heroui-lexical-editor')).toBe(true);
    const compare = docLinks(source(locale, 'compare'));
    expect(compare.has('alternatives')).toBe(true);
    expect(compare.has('heroui-editor-vs-heroui-lexical-editor')).toBe(true);
    const disambiguation = docLinks(
      source(locale, 'heroui-editor-vs-heroui-lexical-editor')
    );
    expect(disambiguation.has('alternatives')).toBe(true);
    expect(disambiguation.has('compare')).toBe(true);
  }
});
