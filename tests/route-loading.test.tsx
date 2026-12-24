import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { RouteLoading } from '../site/components/docs/loading.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';

for (const locale of ['en', 'zh-CN'] as const) {
  const label = locale === 'en' ? 'Loading…' : '正在加载…';
  const render = (docs: boolean) =>
    renderToStaticMarkup(
      <SiteI18nProvider
        locale={locale}
        path={locale === 'en' ? '/docs/blocks' : '/zh-CN/docs/blocks'}
      >
        <RouteLoading docs={docs} />
      </SiteI18nProvider>
    );

  test(`documentation route uses only a skeleton in ${locale}`, () => {
    const html = render(true);
    expect(html).toContain('docs-loading-lines');
    expect(html).not.toContain('data-slot="spinner"');
    expect(html).toContain(`class="sr-only">${label}</output>`);
    expect(html).toContain('aria-live="polite"');
  });

  test(`non-documentation route keeps its spinner in ${locale}`, () => {
    const html = render(false);
    expect(html).toContain('data-slot="spinner"');
    expect(html).not.toContain('docs-loading-lines');
    expect(html).toContain(`<span class="sr-only">${label}</span>`);
    expect(html).toContain('aria-live="polite"');
  });
}
