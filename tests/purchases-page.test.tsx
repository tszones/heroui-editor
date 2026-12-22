import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { ProAccessPanel } from '../site/components/pro-token-panel.tsx';
import {
  noticeFor,
  PurchaseNotice,
} from '../site/components/purchase-notice.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import type { Purchase } from '../site/lib/account-api.ts';
import { offerOnSale, pageOffer } from '../site/lib/offer.ts';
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
            <Router ssrPath="/purchases">
              <OrderCard
                order={{ ...order, status, version }}
                busy={false}
                onDownload={() => {}}
              />
            </Router>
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
      locale === 'en' ? 'No active purchase.' : '没有有效的购买。'
    );
    expect(render(null, null)).toContain('data-slot="spinner"');
    expect(render([], 'load')).toContain('role="alert"');
    expect(render([], 'load')).not.toContain(
      locale === 'en' ? 'No tokens yet.' : '还没有令牌。'
    );
  });
}

test('the address of the page decides the notice, the order decides its state', () => {
  const paid = { ...order, orderId: 'a', status: 'available' };
  const open = { ...order, orderId: 'b', status: 'pending' };
  const refunded = { ...order, orderId: 'c', status: 'refunded' };
  const kind = (search: string, orders: Purchase[]) =>
    noticeFor(search, orders)?.kind;
  expect(kind('paid=a', [open, paid])).toBe('paid');
  expect(kind('paid=b', [open, paid])).toBe('confirming');
  expect(kind('paid=c', [refunded])).toBeUndefined();
  expect(kind('paid=somebody-elses', [paid])).toBeUndefined();
  expect(kind('notice=owned', [paid])).toBe('owned');
  expect(kind('notice=owned', [refunded])).toBeUndefined();
  // The payment arrived while the buyer was on the way to this page.
  expect(kind('notice=confirming', [paid])).toBe('paid');
  expect(kind('notice=confirming', [open])).toBe('confirming');
  expect(kind('', [paid, open])).toBeUndefined();
});

for (const locale of ['en', 'zh-CN'] as const) {
  const show = (item: Purchase, confirming = false) =>
    renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/purchases">
        <Router ssrPath="/purchases">
          <OrderCard
            order={{ ...order, ...item }}
            busy={false}
            confirming={confirming}
            onSale={pageOffer}
            onDownload={() => {}}
          />
        </Router>
      </SiteI18nProvider>
    );
  const en = locale === 'en';
  const now = new Date().toISOString();

  test(`${locale} orders show what was paid and how to ask for a refund`, () => {
    const html = show({ ...order, paidCents: 290, createdAt: now });
    expect(html).toContain('$2.90 USD');
    expect(html).not.toContain('29.00');
    expect(html).toContain('mailto:support@tszones.com?subject=');
    const late = show({ ...order, createdAt: '2026-01-02T00:00:00.000Z' });
    expect(late).not.toContain('mailto:');
    expect(show({ ...order, status: 'refunded' })).toContain('href="/terms"');
  });

  test(`${locale} only an unpaid order of the product on sale can be paid`, () => {
    const pay = en ? 'Continue to payment' : '继续付款';
    const open = { ...order, status: 'pending', createdAt: now };
    expect(show(open)).not.toContain(pay);
    const onSale = { ...open, terms: pageOffer.terms };
    expect(show(onSale)).toContain(pay);
    expect(show(onSale, true)).not.toContain(pay);
    expect(show(onSale, true)).not.toContain(en ? 'Not paid' : '尚未付款');
  });

  test(`${locale} a buyer who comes back reads what happened and what to run`, () => {
    const notice = (search: string, status: string) =>
      renderToStaticMarkup(
        <SiteI18nProvider locale={locale} path="/purchases">
          <Router ssrPath="/purchases" ssrSearch={search}>
            <PurchaseNotice
              email="buyer@example.test"
              orders={[{ ...order, name: pageOffer.name, status }]}
            />
          </Router>
        </SiteI18nProvider>
      );
    const paid = notice('paid=fixture-available', 'available');
    expect(paid).toContain('buyer@example.test');
    expect(paid).toContain('npx heroui-editor-pro add');
    // The manual is online while its product is on sale.
    expect(paid.includes('href="/docs/pro-install"')).toBe(
      offerOnSale !== null
    );
    expect(notice('notice=owned', 'available')).toContain(
      en
        ? 'You already have HeroUI Editor Pro'
        : '你已经有 HeroUI Editor Pro 了'
    );
    const waiting = notice('paid=fixture-available', 'pending');
    expect(waiting).toContain('data-slot="spinner"');
    expect(waiting).not.toContain('npx heroui-editor-pro');
    expect(notice('', 'available')).toBe('');
  });
}
