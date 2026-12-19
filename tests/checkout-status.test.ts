import { expect, test } from 'bun:test';
import { fetchCheckoutStatus } from '../site/lib/checkout-status.ts';

function fetcher(body: unknown, status = 200) {
  return (async (_input: RequestInfo | URL) =>
    Response.json(body, { status })) as typeof fetch;
}

test('checkout config maps test, live, closed and unknown without truthy coercion', async () => {
  for (const [body, expected] of [
    [{ checkoutEnabled: true, stripeTestMode: true }, 'test'],
    [{ checkoutEnabled: true, stripeTestMode: false }, 'live'],
    [{ checkoutEnabled: false, stripeTestMode: true }, 'disabled'],
    [{ checkoutEnabled: false, stripeTestMode: false }, 'disabled'],
    [{ checkoutEnabled: false, stripeTestMode: null }, 'disabled'],
    [{ checkoutEnabled: true, stripeTestMode: null }, 'unknown'],
    [{ checkoutEnabled: 'true', stripeTestMode: true }, 'unknown'],
    [{ checkoutEnabled: true, stripeTestMode: 'false' }, 'unknown'],
    [{ checkoutEnabled: true }, 'unknown'],
    [{}, 'unknown'],
    [null, 'unknown'],
    [[], 'unknown'],
  ] as const) {
    expect(await fetchCheckoutStatus(fetcher(body))).toBe(expected);
  }
});

test('public config bypasses caches, omits credentials and bounds request time', async () => {
  const capture = (async (input: RequestInfo | URL, init?: RequestInit) => {
    expect(input).toBe('/api/checkout/config');
    expect(init?.credentials).toBe('omit');
    expect(init?.cache).toBe('no-store');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    return Response.json({ checkoutEnabled: true, stripeTestMode: true });
  }) as typeof fetch;
  expect(await fetchCheckoutStatus(capture)).toBe('test');
});

test('network, non-JSON and non-success responses never imply safe test checkout', async () => {
  const failures = [
    fetcher({ checkoutEnabled: true, stripeTestMode: true }, 503),
    (async (_input: RequestInfo | URL) =>
      new Response('<html>error</html>')) as typeof fetch,
    (async (_input: RequestInfo | URL): Promise<Response> => {
      throw new Error('offline');
    }) as typeof fetch,
  ];
  for (const fail of failures)
    expect(await fetchCheckoutStatus(fail)).toBe('unknown');
});
