import { expect, test } from 'bun:test';
import { exportEmailDocument } from '../site/lib/email-api.ts';

const input = {
  subject: 'Hello {{name}}',
  preheader: 'Preview {{product}}',
  markdown: 'Body',
};

function fetcherFor(
  response: Response | (() => Promise<Response>),
  record?: { url?: string; init?: RequestInit }
) {
  return (async (value: RequestInfo | URL, init?: RequestInit) => {
    if (record) {
      record.url = String(value);
      record.init = init;
    }
    return typeof response === 'function' ? response() : response;
  }) as typeof fetch;
}

test('success returns html and text from same-origin JSON export', async () => {
  const record: { url?: string; init?: RequestInit } = {};
  const outcome = await exportEmailDocument({
    input,
    locale: 'en',
    returnPath: '/blocks/email-editor',
    fetcher: fetcherFor(
      Response.json({ html: '<!doctype html><p>x</p>', text: 'x' }),
      record
    ),
  });
  expect(outcome).toEqual({
    kind: 'ok',
    html: '<!doctype html><p>x</p>',
    text: 'x',
  });
  expect(record.url).toBe('/api/email/export');
  expect(record.init?.method).toBe('POST');
  expect(record.init?.credentials).toBe('include');
  expect(new Headers(record.init?.headers).get('content-type')).toBe(
    'application/json'
  );
  expect(JSON.parse(String(record.init?.body))).toEqual(input);
});

test('401 redirects to localized login with the current path', async () => {
  expect(
    await exportEmailDocument({
      input,
      locale: 'en',
      returnPath: '/blocks/email-editor',
      fetcher: fetcherFor(
        Response.json({ error: 'Unauthorized' }, { status: 401 })
      ),
    })
  ).toEqual({
    kind: 'redirect',
    url: '/login?next=%2Fblocks%2Femail-editor',
  });
  expect(
    await exportEmailDocument({
      input,
      locale: 'zh-CN',
      returnPath: '/zh-CN/blocks/email-editor',
      fetcher: fetcherFor(
        Response.json({ error: 'Unauthorized' }, { status: 401 })
      ),
    })
  ).toEqual({
    kind: 'redirect',
    url: '/zh-CN/login?next=%2Fzh-CN%2Fblocks%2Femail-editor',
  });
});

test('403 purchase_required and 400 validation map to readable outcomes', async () => {
  expect(
    await exportEmailDocument({
      input,
      locale: 'en',
      returnPath: '/blocks/email-editor',
      fetcher: fetcherFor(
        Response.json(
          { error: 'Blocks Pro purchase required', code: 'purchase_required' },
          { status: 403 }
        )
      ),
    })
  ).toEqual({ kind: 'purchase_required' });
  expect(
    await exportEmailDocument({
      input,
      locale: 'en',
      returnPath: '/blocks/email-editor',
      fetcher: fetcherFor(
        Response.json({ error: 'Forbidden' }, { status: 403 })
      ),
    })
  ).toEqual({ kind: 'error' });
  expect(
    await exportEmailDocument({
      input,
      locale: 'zh-CN',
      returnPath: '/zh-CN/blocks/email-editor',
      fetcher: fetcherFor(
        Response.json({ error: 'Body is required' }, { status: 400 })
      ),
    })
  ).toEqual({ kind: 'invalid' });
});

test('network failures and malformed success bodies become errors', async () => {
  for (const response of [
    () => Promise.resolve(Response.json({ error: 'server' }, { status: 500 })),
    () => Promise.resolve(Response.json({ html: 1, text: 'x' })),
    () => Promise.resolve(new Response('<html>bad</html>')),
    () => Promise.reject(new Error('offline')),
  ]) {
    expect(
      await exportEmailDocument({
        input,
        locale: 'en',
        returnPath: '/blocks/email-editor',
        fetcher: fetcherFor(response),
      })
    ).toEqual({ kind: 'error' });
  }
});
