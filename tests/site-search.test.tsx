import { expect, mock, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { localizedDocCatalog } from '../site/i18n/localized-catalog.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { docFile } from '../site/lib/doc-file.ts';
import { createDocSearchIndex, searchDocs } from '../site/lib/doc-search.ts';
import { buildSiteSearchIndex } from '../site/lib/site-search.ts';

mock.module('virtual:editor-doc-search', () => ({
  default: { en: {}, 'zh-CN': {} },
}));

/** The paid editor's manual is found too, while that is on sale. */
const withoutManual = (links: string[]) =>
  links.filter((href) => !href.includes('/docs/pro-'));

function sources(locale: 'en' | 'zh-CN') {
  return Object.fromEntries(
    (locale === 'en' ? docCatalog : localizedDocCatalog(locale)).map(
      ({ slug }) => [
        `../docs/${slug}.mdx`,
        readFileSync(
          new URL(`../${docFile(locale, slug)}`, import.meta.url),
          'utf8'
        ),
      ]
    )
  );
}

const en = buildSiteSearchIndex(
  'en',
  createDocSearchIndex(docCatalog, sources('en'))
);
const zh = buildSiteSearchIndex(
  'zh-CN',
  createDocSearchIndex(localizedDocCatalog('zh-CN'), sources('zh-CN'))
);

test('search keeps documentation results and adds examples and layouts', () => {
  expect(searchDocs(en, 'mermaid')[0]).toMatchObject({
    href: '/docs/blocks#mermaid-diagrams',
    kind: 'docs',
  });
  expect(searchDocs(en, 'installation')[0].href).toBe('/docs/installation');
  expect(searchDocs(zh, '表格')[0]).toMatchObject({
    href: '/docs/blocks#tables',
    title: '块与格式',
    kind: 'docs',
  });
  expect(
    searchDocs(en, 'right-to-left').find((hit) => hit.kind === 'examples')
  ).toMatchObject({
    title: 'Right-to-left writing',
    href: '/examples/right-to-left',
  });
  expect(
    searchDocs(en, 'sheet').find((hit) => hit.kind === 'layouts')
  ).toMatchObject({
    title: 'Sheet editor',
    href: '/blocks/sheet-editor',
  });
  expect(
    searchDocs(zh, '侧边面板').find((hit) => hit.kind === 'layouts')
  ).toMatchObject({
    title: '侧边面板编辑器',
    href: '/blocks/sheet-editor',
  });
  expect(
    searchDocs(en, 'Writing').some(
      (hit) => hit.kind === 'examples' && hit.href === '/examples/right-to-left'
    )
  ).toBe(true);
  expect(
    searchDocs(zh, '写作').some(
      (hit) => hit.kind === 'examples' && hit.href === '/examples/right-to-left'
    )
  ).toBe(true);
});

test('search leads to the Markdown converter', () => {
  const first = (index: typeof en, query: string) =>
    searchDocs(index, query)[0]?.href;
  for (const query of ['word to markdown', 'google docs to markdown', 'docx'])
    expect(first(en, query), query).toBe('/word-to-markdown');
  for (const query of ['word 转 markdown', 'google 文档'])
    expect(first(zh, query), query).toBe('/word-to-markdown');
});

test('fixed queries rank focused pages and exclude incidental body matches', () => {
  expect(searchDocs(zh, '侧边面板').map(({ href }) => href)).toEqual([
    '/blocks/sheet-editor',
  ]);
  expect(searchDocs(en, 'right-to-left')[0]?.href).toBe(
    '/examples/right-to-left'
  );
  expect(withoutManual(searchDocs(zh, '评论').map(({ href }) => href))).toEqual(
    [
      '/docs/comments',
      '/docs/review-a-document',
      '/docs/store-comments',
      '/examples/comments',
      '/components#commentPanels',
      '/docs/react-rich-text-editor#scenarios',
      '/docs/source-registry#link-find-outline-and-comment-panels',
    '/docs/faq#comments-and-suggestions',
      '/docs/build-a-notion-like-editor#extensions',
      '/docs/draft-js-alternatives#free-comments-and-suggested-changes',
      '/docs/tiptap-alternatives#free-comments-and-suggested-changes',
      '/docs/blocknote-alternatives#does-blocknote-have-comments',
      '/docs/quill-alternatives#free-comments-and-suggested-changes',
      '/docs/tinymce-alternatives#free-comments-and-suggested-changes',
      '/docs/ckeditor-alternatives#free-comments-and-suggested-changes',
      '/docs/froala-alternatives#free-comments-and-suggested-changes',
      '/docs/editorjs-alternatives#free-comments-and-suggested-changes',
      '/docs/slate-alternatives#free-comments-and-suggested-changes',
      '/docs/prosemirror-alternatives#free-comments-and-suggested-changes',
      '/docs/lexical-alternatives#free-comments-and-suggested-changes',
      '/docs/plate-alternatives#free-comments-and-suggested-changes',
      '/docs/wangeditor-alternatives#free-comments-and-suggested-changes',
      '/docs/umo-editor-alternatives#free-comments-and-suggested-changes',
      '/docs/vditor-alternatives#free-comments-and-suggested-changes',
      '/templates#comments',
      '/docs/heroui-editor-vs-heroui-lexical-editor',
      '/docs/api-review',
    ]
  );
  expect(searchDocs(en, 'sheet').map(({ href }) => href)).toEqual([
    '/blocks/sheet-editor',
  ]);
  expect(searchDocs(en, 'ai').map(({ href }) => href)).toEqual([
    '/docs/ai-tools',
    '/docs/connect-your-ai',
    '/docs/ai-diff',
    '/docs/froala-alternatives#does-froala-include-collaboration-and-ai',
    '/examples/ai-diff',
  ]);
  expect(searchDocs(zh, '多语言')[0]?.href).toBe('/docs/localization');
  expect(searchDocs(en, 'frequently asked questions')[0]?.href).toBe(
    '/docs/faq'
  );
  expect(searchDocs(zh, '常见问题')[0]?.href).toBe('/docs/faq');
  expect(searchDocs(zh, '无障碍')[0]?.href).toBe('/docs/accessibility');
});

async function dialogHtml(locale: 'en' | 'zh-CN', query: string) {
  const { DocsSearchResults } = await import(
    '../site/components/docs/search-dialog.tsx'
  );
  const base = locale === 'en' ? '' : '/zh-CN';
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/docs/introduction">
      <Router base={base} ssrPath={`${base}/docs/introduction`}>
        <DocsSearchResults
          query={query}
          position={0}
          onMove={() => {}}
          onClose={() => {}}
        />
      </Router>
    </SiteI18nProvider>
  );
}

test('search dialog labels results and uses the locale route', async () => {
  const zhHtml = await dialogHtml('zh-CN', '侧边面板');
  expect(zhHtml).toContain('侧边面板编辑器');
  expect(zhHtml).toContain('>布局<');
  expect(zhHtml).toContain('href="/zh-CN/blocks/sheet-editor"');
  expect(zhHtml).toContain('data-kind="layouts"');
  expect(zhHtml).not.toContain('试试搜索');
  expect(
    [...zhHtml.matchAll(/href="([^"]+)"/g)].map((match) => match[1])
  ).toEqual(['/zh-CN/blocks/sheet-editor']);

  const enHtml = await dialogHtml('en', 'right-to-left');
  expect(enHtml).toContain('Right-to-left writing');
  expect(enHtml).toContain('>Example<');
  expect(enHtml).toContain('href="/examples/right-to-left"');
  expect(enHtml).toContain('data-kind="examples"');
  expect([...enHtml.matchAll(/href="([^"]+)"/g)][0]?.[1]).toBe(
    '/examples/right-to-left'
  );

  const commentsHtml = await dialogHtml('zh-CN', '评论');
  expect(
    withoutManual(
      [...commentsHtml.matchAll(/href="([^"]+)"/g)].map((match) => match[1])
    )
  ).toEqual([
    '/zh-CN/docs/comments',
    '/zh-CN/docs/review-a-document',
    '/zh-CN/docs/store-comments',
    '/zh-CN/examples/comments',
    '/zh-CN/components#commentPanels',
    '/zh-CN/templates#comments',
    '/zh-CN/docs/react-rich-text-editor',
    '/zh-CN/docs/heroui-editor-vs-heroui-lexical-editor',
    '/zh-CN/docs/build-a-notion-like-editor',
    '/zh-CN/docs/api-review',
  ]);

  const empty = await dialogHtml('en', 'no-such-feature-23851');
  expect(empty).toContain('No pages found for “no-such-feature-23851”.');
});
