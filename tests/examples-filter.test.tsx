import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { DocsSidebar } from '../site/components/docs/sidebar.tsx';
import { localizedExamplesInSidebarOrder } from '../site/i18n/localized-catalog.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { exampleCatalog } from '../site/lib/example-catalog.ts';
import { exampleCategories } from '../site/lib/example-entry.ts';

function renderSidebar(
  locale: 'en' | 'zh-CN',
  path: string,
  props: Parameters<typeof DocsSidebar>[0]
) {
  const base = locale === 'zh-CN' ? '/zh-CN' : '';
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Router base={base} ssrPath={base + path}>
        <DocsSidebar {...props} />
      </Router>
    </SiteI18nProvider>
  );
}

test('examples follow sidebar category order for adjacent navigation', () => {
  const ordered = localizedExamplesInSidebarOrder('en');
  expect(ordered).toHaveLength(exampleCatalog.length);
  expect(new Set(ordered.map((entry) => entry.id)).size).toBe(
    exampleCatalog.length
  );
  expect(ordered.slice(0, 11).map((entry) => entry.id)).toEqual([
    'basic-editor',
    'seeded-editor',
    'writing-tools',
    'right-to-left',
    'plain-editor',
    'compact-editor',
    'simple-editor',
    'toolbar-top',
    'toolbar-bottom',
    'fullscreen',
    'variables',
  ]);
  expect(ordered[11].id).toBe('annotations');
  expect(ordered.at(-1)?.id).toBe('custom-composition');
  expect(localizedExamplesInSidebarOrder('zh-CN')[0].title).toBe('编辑器');
});

test('examples sidebar groups all examples by category and marks the current one', () => {
  const html = renderSidebar('en', '/examples/basic-editor', {
    examples: true,
    exampleSlug: 'basic-editor',
  });
  expect(html).toContain('data-section="examples"');
  expect(html).toContain('aria-label="Examples"');
  expect(html.includes('docs-templates-links')).toBe(false);
  for (const category of exampleCategories) {
    expect(html).toContain(`>${category}</p>`);
  }
  const categoryPositions = exampleCategories.map((category) =>
    html.indexOf(`>${category}</p>`)
  );
  expect(categoryPositions).toEqual(
    [...categoryPositions].sort((a, b) => a - b)
  );
  expect(html.match(/href="\/examples\/[^"]+"/g)).toHaveLength(
    exampleCatalog.length
  );
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toContain('aria-current="page" href="/examples/basic-editor"');
});

test('examples sidebar localizes categories, titles and links', () => {
  const html = renderSidebar('zh-CN', '/examples/basic-editor', {
    examples: true,
    exampleSlug: 'basic-editor',
  });
  expect(html).toContain('aria-label="示例"');
  expect(html).toContain('>写作</p>');
  expect(html).toContain('>格式</p>');
  expect(html).toContain('>块</p>');
  expect(html).toContain('>文档</p>');
  expect(html).toContain(
    'aria-current="page" href="/zh-CN/examples/basic-editor"'
  );
});

test('docs and examples sidebars render independent navigation bodies', () => {
  const docs = renderSidebar('en', '/docs/introduction', {
    currentSlug: 'introduction',
  });
  expect(docs).toContain('data-section="docs"');
  expect(docs).toContain('docs-templates-links');
  expect(docs).toContain('href="/docs/introduction"');
  expect(docs.includes('href="/examples/')).toBe(false);

  const examples = renderSidebar('en', '/examples/basic-editor', {
    currentSlug: 'introduction',
    examples: true,
    exampleSlug: 'basic-editor',
  });
  expect(examples).toContain('data-section="examples"');
  expect(examples.includes('href="/docs/introduction"')).toBe(false);
  expect(examples).toContain('href="/examples/basic-editor"');
  expect(examples).toContain('aria-current="page"');
});
