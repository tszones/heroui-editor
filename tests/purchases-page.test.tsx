import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { ProAccessPanel } from '../site/components/pro-token-panel.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import type { Purchase } from '../site/lib/account-api.ts';
import { OrderCard } from '../site/pages/purchases.tsx';

const order: Purchase = {
  orderId: 'fixture-available',
  version: '0.3.0',
  terms: 'fixture-terms',
  cents: 2900,
  currency: 'usd',
  status: 'available',
  createdAt: '2026-12-20T10:00:00.000Z',
};

for (const locale of ['en', 'zh-CN'] as const) {
  test(`${locale} orders show amount, date and state without release versions`, () => {
    for (const status of [
      'available',
      'expired',
      'refunded',
      'review',
      'pending',
      'disputed',
      'failed',
    ]) {
      for (const version of ['0.3.0', '0.2.1']) {
        const html = renderToStaticMarkup(
          <SiteI18nProvider locale={locale} path="/purchases">
            <OrderCard
              order={{ ...order, status, version }}
              busy={false}
              onDownload={() => {}}
            />
          </SiteI18nProvider>
        );
        for (const forbidden of ['Version', '版本', '0.3.0', '0.2.1'])
          expect(html).not.toContain(forbidden);
        expect(html).toContain('HeroUI Editor Blocks Pro');
        expect(html).toContain('29.00');
        expect(html).toContain('USD');
        expect(html).toContain('dateTime="2026-12-20T10:00:00.000Z"');
        expect(
          html.includes(locale === 'en' ? 'Download archive' : '下载压缩包')
        ).toBe(status === 'available');
        expect(html).toContain('<dl');
      }
    }
  });

  test(`${locale} token panel retains empty, loading, error and unlicensed states`, () => {
    const props = {
      licenseKnown: true,
      licensedUntil: null,
      revealed: null,
      name: '',
      busy: false,
      onName: () => {},
      onCreate: () => {},
      onRevoke: () => {},
    };
    const render = (tokens: [] | null, tokenError: 'load' | null) =>
      renderToStaticMarkup(
        <SiteI18nProvider locale={locale} path="/purchases">
          <Router ssrPath="/purchases">
            <ProAccessPanel
              {...props}
              tokens={tokens}
              tokenError={tokenError}
            />
          </Router>
        </SiteI18nProvider>
      );
    expect(render([], null)).toContain(
      locale === 'en' ? 'No tokens yet.' : '还没有令牌。'
    );
    expect(render([], null)).toContain(
      locale === 'en'
        ? 'No active Blocks Pro purchase.'
        : '没有有效的 Blocks Pro 购买。'
    );
    expect(render(null, null)).toContain('data-slot="spinner"');
    expect(render([], 'load')).toContain('role="alert"');
    expect(render([], 'load')).not.toContain(
      locale === 'en' ? 'No tokens yet.' : '还没有令牌。'
    );
  });
}
