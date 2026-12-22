import { expect, test } from 'bun:test';
import { startCheckout } from '../site/lib/checkout-api.ts';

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
    attempt: 'attempt-fixed',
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
  expect(JSON.parse(String(record.init?.body))).toEqual({
    attempt: 'attempt-fixed',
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
        attempt: 'a',
        fetcher: fetcherFor(response),
      })
    ).toEqual({ kind: 'error' });
  }
});

test('anonymous checkout redirects to localized login with the current path', async () => {
  expect(
    await startCheckout({
      locale: 'en',
      returnPath: '/pricing',
      attempt: 'a',
      fetcher: fetcherFor(
        Response.json({ error: 'Unauthorized' }, { status: 401 })
      ),
    })
  ).toEqual({ kind: 'redirect', url: '/login?next=%2Fpricing' });
  expect(
    await startCheckout({
      locale: 'zh-CN',
      returnPath: '/zh-CN/pricing',
      attempt: 'a',
      fetcher: fetcherFor(
        Response.json({ error: 'Unauthorized' }, { status: 401 })
      ),
    })
  ).toEqual({
    kind: 'redirect',
    url: '/zh-CN/login?next=%2Fzh-CN%2Fpricing',
  });
});

test('success returns the Stripe URL and existing orders redirect to purchases', async () => {
  const redirect = await startCheckout({
    locale: 'en',
    returnPath: '/pricing',
    attempt: 'a',
    fetcher: fetcherFor(
      Response.json({ orderId: 'order', url: 'https://checkout.stripe.test/s' })
    ),
  });
  expect(redirect).toEqual({
    kind: 'redirect',
    url: 'https://checkout.stripe.test/s',
  });
  for (const [locale, expected] of [
    ['en', '/purchases'],
    ['zh-CN', '/zh-CN/purchases'],
  ] as const) {
    expect(
      await startCheckout({
        locale,
        returnPath: '/pricing',
        attempt: 'a',
        fetcher: fetcherFor(
          Response.json({ error: 'Existing order' }, { status: 409 })
        ),
      })
    ).toEqual({ kind: 'redirect', url: expected });
  }
});

test('attempt defaults to a random UUID', async () => {
  const record: { url?: string; init?: RequestInit } = {};
  await startCheckout({
    locale: 'en',
    returnPath: '/pricing',
    fetcher: fetcherFor(
      Response.json({ error: 'Existing order' }, { status: 409 }),
      record
    ),
  });
  const body = JSON.parse(String(record.init?.body)) as { attempt: string };
  expect(body.attempt).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
  );
});

test('an unconfirmed address is confirmed first and comes back to the purchase', async () => {
  const answer = (code: string) =>
    startCheckout({
      locale: 'zh-CN',
      returnPath: '/zh-CN/pricing?plan=page',
      fetcher: fetcherFor(Response.json({ code }, { status: 403 })),
    });
  expect(await answer('email_unconfirmed')).toEqual({
    kind: 'redirect',
    url: '/zh-CN/confirm-email?next=%2Fzh-CN%2Fpricing%3Fplan%3Dpage',
  });
  expect(await answer('other')).toEqual({ kind: 'error' });
});

test('only an opened payment page counts, not signing in or confirming first', async () => {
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
    await answer(Response.json({ code: 'email_unconfirmed' }, { status: 403 }));
    await answer(Response.json({}, { status: 409 }));
    await answer(Response.json({}, { status: 500 }));
    expect(counted).toEqual([]);
    await answer(Response.json({ url: 'https://checkout.stripe.com/c/pay/x' }));
    expect(counted).toEqual(['open-checkout']);
  } finally {
    page.window = before;
  }
});
