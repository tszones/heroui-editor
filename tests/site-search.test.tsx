import { expect, mock, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { localizedDocCatalog } from '../site/i18n/localized-catalog.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { createDocSearchIndex, searchDocs } from '../site/lib/doc-search.ts';
import { buildSiteSearchIndex } from '../site/lib/site-search.ts';

mock.module('virtual:editor-doc-search', () => ({
  default: { en: {}, 'zh-CN': {} },
}));

function sources(locale: 'en' | 'zh-CN') {
  return Object.fromEntries(
    (locale === 'en' ? docCatalog : localizedDocCatalog(locale)).map(
      ({ slug }) => [
        `../docs/${slug}.mdx`,
        readFileSync(
          new URL(
            locale === 'en'
              ? `../site/docs/${slug}.mdx`
              : `../site/docs/${locale}/${slug}.mdx`,
            import.meta.url
          ),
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

test('search keeps documentation results and adds examples and templates', () => {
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
    searchDocs(en, 'sheet').find((hit) => hit.kind === 'templates')
  ).toMatchObject({
    title: 'Sheet editor',
    href: '/blocks/sheet-editor',
  });
  expect(
    searchDocs(zh, '侧边面板').find((hit) => hit.kind === 'templates')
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

test('search dialog labels results and uses the locale route', async () => {
  const { DocsSearchDialog } = await import(
    '../site/components/docs/search-dialog.tsx'
  );
  const zhHtml = renderToStaticMarkup(
    <SiteI18nProvider locale="zh-CN" path="/docs/introduction">
      <Router base="/zh-CN" ssrPath="/zh-CN/docs/introduction">
        <DocsSearchDialog
          query="侧边面板"
          onQueryChange={() => {}}
          onClose={() => {}}
        />
      </Router>
    </SiteI18nProvider>
  );
  expect(zhHtml).toContain('侧边面板编辑器');
  expect(zhHtml).toContain('>模板<');
  expect(zhHtml).toContain('href="/zh-CN/blocks/sheet-editor"');
  expect(zhHtml).toContain('data-kind="templates"');
  expect(zhHtml).not.toContain('试试搜索');

  const enHtml = renderToStaticMarkup(
    <SiteI18nProvider locale="en" path="/docs/introduction">
      <Router ssrPath="/docs/introduction">
        <DocsSearchDialog
          query="right-to-left"
          onQueryChange={() => {}}
          onClose={() => {}}
        />
      </Router>
    </SiteI18nProvider>
  );
  expect(enHtml).toContain('Right-to-left writing');
  expect(enHtml).toContain('>Example<');
  expect(enHtml).toContain('href="/examples/right-to-left"');
  expect(enHtml).toContain('data-kind="examples"');

  const empty = renderToStaticMarkup(
    <SiteI18nProvider locale="en" path="/docs/introduction">
      <Router ssrPath="/docs/introduction">
        <DocsSearchDialog
          query="no-such-feature-23851"
          onQueryChange={() => {}}
          onClose={() => {}}
        />
      </Router>
    </SiteI18nProvider>
  );
  expect(empty).toContain('No pages found for “no-such-feature-23851”.');
});
