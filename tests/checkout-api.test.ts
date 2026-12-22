import { expect, test } from 'bun:test';
import { localDestination } from '../site/lib/after-confirm.ts';
import { buttonPage, buyPath, hasCode } from '../site/lib/buy-path.ts';
import { startCheckout } from '../site/lib/checkout-api.ts';
import { safeNext } from '../site/lib/safe-next.ts';

function fetcherFor(
  response: Response | (() => Promise<Response>),
  record?: { url?: string; init?: RequestInit }
) {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (record) {
      record.url = String(input);
      record.init = init;
    }
    return typeof response === 'function' ? response() : response;
  }) as typeof fetch;
}

test('disabled checkout returns the disabled outcome for 503 checkout_disabled', async () => {
  const record: { url?: string; init?: RequestInit } = {};
  const outcome = await startCheckout({
    locale: 'en',
    returnPath: '/pricing',
    fetcher: fetcherFor(
      Response.json(
        { error: 'Checkout is not enabled', code: 'checkout_disabled' },
        { status: 503 }
      ),
      record
    ),
  });
  expect(outcome).toEqual({ kind: 'disabled' });
  expect(record.url).toBe('/api/checkout');
  expect(record.init?.method).toBe('POST');
  expect(record.init?.credentials).toBe('include');
  expect(new Headers(record.init?.headers).get('content-type')).toBe(
    'application/json'
  );
  // The server takes the language and the way back from it.
  expect(JSON.parse(String(record.init?.body))).toEqual({
    returnPath: '/pricing',
    code: false,
  });
});

test('other server failures and network errors return a generic error', async () => {
  for (const response of [
    () =>
      Promise.resolve(
        Response.json({ error: 'Stripe is not configured' }, { status: 503 })
      ),
    () =>
      Promise.resolve(
        new Response('<html>bad gateway</html>', { status: 503 })
      ),
    () => Promise.resolve(Response.json({ error: 'bad' }, { status: 400 })),
    () => Promise.resolve(Response.json({ error: 'server' }, { status: 500 })),
    () => Promise.resolve(Response.json({ url: '' }, { status: 200 })),
    () => Promise.reject(new Error('offline')),
  ]) {
    expect(
      await startCheckout({
        locale: 'en',
        returnPath: '/pricing',
        fetcher: fetcherFor(response),
      })
    ).toEqual({ kind: 'error' });
  }
});

test('a signed-out buyer makes an account and goes straight on to the payment', async () => {
  const signedOut = (
    locale: 'en' | 'zh-CN',
    returnPath: string,
    code?: boolean
  ) =>
    startCheckout({
      locale,
      returnPath,
      code,
      fetcher: fetcherFor(
        Response.json({ error: 'Unauthorized' }, { status: 401 })
      ),
    });
  expect(await signedOut('en', '/pro')).toEqual({
    kind: 'redirect',
    url: '/register?next=%2Fbuy%3Ffrom%3Dpro',
  });
  const zh = await signedOut('zh-CN', '/zh-CN/pricing', true);
  expect(zh).toEqual({
    kind: 'redirect',
    url: '/zh-CN/register?next=%2Fbuy%3Ffrom%3Dpricing%26code%3D1',
  });
  // The sign-in page accepts it and keeps the language.
  const next = new URLSearchParams('next=%2Fbuy%3Ffrom%3Dpro').get('next');
  expect(localDestination('zh-CN', safeNext(next))).toBe('/zh-CN/buy?from=pro');
});

test('only our pages with a purchase button are a way back', () => {
  expect(buyPath('/zh-CN/pro?code=X#price', true)).toBe('/buy?from=pro&code=1');
  expect(buyPath('/purchases', false)).toBe('/buy?from=purchases');
  for (const other of ['', '/', '//evil.example/pro', '/pro/x', 'https://a.b'])
    expect(buttonPage(other)).toBe('/pricing');
  expect(['?code', '?code=', '?a=1&code=SALE'].every(hasCode)).toBe(true);
  expect(hasCode('?codes=1')).toBe(false);
});

test('success returns the Stripe URL and existing orders redirect to purchases', async () => {
  const redirect = await startCheckout({
    locale: 'en',
    returnPath: '/pricing',
    fetcher: fetcherFor(
      Response.json({ orderId: 'order', url: 'https://checkout.stripe.test/s' })
    ),
  });
  expect(redirect).toEqual({
    kind: 'redirect',
    url: 'https://checkout.stripe.test/s',
  });
  for (const [locale, code, expected] of [
    ['en', undefined, '/purchases'],
    ['en', 'order_paused', '/purchases'],
    ['en', 'order_owned', '/purchases?notice=owned'],
    ['zh-CN', 'order_confirming', '/zh-CN/purchases?notice=confirming'],
  ] as const) {
    expect(
      await startCheckout({
        locale,
        returnPath: '/pricing',
        fetcher: fetcherFor(
          Response.json({ error: 'Existing order', code }, { status: 409 })
        ),
      })
    ).toEqual({ kind: 'redirect', url: expected });
  }
});

test('only an opened payment page counts, not signing in first', async () => {
  const counted: string[] = [];
  const page = globalThis as { window?: unknown };
  const before = page.window;
  page.window = { umami: { track: (name: string) => counted.push(name) } };
  const answer = (response: Response) =>
    startCheckout({
      locale: 'en',
      returnPath: '/pricing',
      fetcher: fetcherFor(response),
    });
  try {
    await answer(Response.json({}, { status: 401 }));
    await answer(Response.json({}, { status: 403 }));
    await answer(Response.json({}, { status: 409 }));
    await answer(Response.json({}, { status: 500 }));
    expect(counted).toEqual([]);
    await answer(Response.json({ url: 'https://checkout.stripe.com/c/pay/x' }));
    expect(counted).toEqual(['open-checkout']);
  } finally {
    page.window = before;
  }
});
