import { afterEach, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { localeBase } from '../site/i18n/config.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { getBuyState, subscribeBuy } from '../site/lib/buy-now.ts';
import { BuyPage } from '../site/pages/buy.tsx';

const page = globalThis as { window?: unknown };
const before = { fetch: globalThis.fetch, window: page.window };
afterEach(() => {
  globalThis.fetch = before.fetch;
  page.window = before.window;
});

/** Opens `/buy` in a browser that gets this answer from the server. */
async function open(search: string, answer: Response) {
  const sent: unknown[] = [];
  const went: string[] = [];
  page.window = {
    location: { search, replace: (url: string) => went.push(url) },
  };
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    return answer;
  }) as typeof fetch;
  let changes = 0;
  const stop = subscribeBuy(() => {
    changes += 1;
  }, 'zh-CN');
  // Another part of the page that looks does not buy again.
  subscribeBuy(() => {}, 'zh-CN')();
  await new Promise((resolve) => setTimeout(resolve, 5));
  stop();
  return { changes, sent, state: getBuyState(), went };
}

test('says that the payment page is opening', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/buy">
        <Router base={localeBase(locale)} ssrPath="/buy?from=pro">
          <BuyPage />
        </Router>
      </SiteI18nProvider>
    );
    expect(html).toContain(messages[locale].checkout.buying);
    expect(html).not.toContain('role="alert"');
  }
});

test('a failure and closed sales stay on the page', async () => {
  const failed = await open('?from=pro', new Response('', { status: 502 }));
  expect(failed).toMatchObject({ state: 'failed', went: [] });
  expect(failed.sent).toEqual([{ returnPath: '/zh-CN/pro', code: false }]);
  const closed = await open(
    '?from=//evil.example&code=1',
    Response.json({ code: 'checkout_disabled' }, { status: 503 })
  );
  expect(closed).toMatchObject({ state: 'closed', went: [] });
  expect(closed.sent).toEqual([{ returnPath: '/zh-CN/pricing', code: true }]);
});

test('goes on to the payment page once, without a place in the history', async () => {
  const url = 'https://checkout.stripe.test/s';
  const { sent, went } = await open('?from=pro', Response.json({ url }));
  expect(went).toEqual([url]);
  expect(sent).toHaveLength(1);
});
