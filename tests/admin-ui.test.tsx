import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import {
  fetchAdminStats,
  type RegistrationStats,
} from '../site/lib/admin-api.ts';
import { AdminStatsView } from '../site/pages/admin.tsx';

function renderLocale(
  locale: 'en' | 'zh-CN',
  path: string,
  node: React.ReactNode
) {
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Router base={locale === 'zh-CN' ? '/zh-CN' : ''} ssrPath={path}>
        {node}
      </Router>
    </SiteI18nProvider>
  );
}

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

const userList = { total: 0, paidTotal: 0, users: [] };

const stats: RegistrationStats = {
  timezone: 'Asia/Shanghai',
  total: 3,
  days: [
    { date: '2026-01-15', count: 2 },
    { date: '2026-01-14', count: 1 },
  ],
};

test('admin stats request parses 200 payload with credentials', async () => {
  const record: { url?: string; init?: RequestInit } = {};
  const outcome = await fetchAdminStats({
    locale: 'en',
    returnPath: '/admin',
    fetcher: fetcherFor(Response.json({ ...stats, userList }), record),
  });
  expect(outcome).toEqual({ kind: 'ok', stats, userList });
  expect(record.url).toBe('/api/admin/stats?include=users');
  expect(record.init?.method).toBe('GET');
  expect(record.init?.credentials).toBe('include');
});

test('admin stats 401 redirects to localized login with the current path', async () => {
  expect(
    await fetchAdminStats({
      locale: 'en',
      returnPath: '/admin',
      fetcher: fetcherFor(
        Response.json({ error: 'Unauthorized' }, { status: 401 })
      ),
    })
  ).toEqual({ kind: 'redirect', url: '/login?next=%2Fadmin' });
  expect(
    await fetchAdminStats({
      locale: 'zh-CN',
      returnPath: '/zh-CN/admin',
      fetcher: fetcherFor(
        Response.json({ error: 'Unauthorized' }, { status: 401 })
      ),
    })
  ).toEqual({ kind: 'redirect', url: '/zh-CN/login?next=%2Fzh-CN%2Fadmin' });
});

test('admin stats 403 and invalid responses map to forbidden and error', async () => {
  expect(
    await fetchAdminStats({
      locale: 'en',
      returnPath: '/admin',
      fetcher: fetcherFor(
        Response.json({ error: 'Forbidden' }, { status: 403 })
      ),
    })
  ).toEqual({ kind: 'forbidden' });
  for (const response of [
    Response.json({ error: 'server' }, { status: 500 }),
    Response.json({ timezone: 'Asia/Shanghai', total: 1 }),
    Response.json({ ...stats, days: [{ date: 1, count: 2 }] }),
    new Response('<html>not json</html>'),
    () => Promise.reject(new Error('offline')),
  ])
    expect(
      await fetchAdminStats({
        locale: 'en',
        returnPath: '/admin',
        fetcher: fetcherFor(response),
      })
    ).toEqual({ kind: 'error' });
});

test('admin view renders daily counts and total for allowed users', () => {
  const html = renderLocale(
    'en',
    '/admin',
    <AdminStatsView
      state={{ status: 'ready', stats, userList }}
      onRetry={() => {}}
      section="registrations"
    />
  );
  expect(html).toContain('Admin');
  expect(html).toContain('Total: 3');
  expect(html).toContain('2026-01-15');
  expect(html).toContain('2026-01-14');
  expect(html).toContain('New users');
  expect(html).not.toContain('@example.test');
});

test('admin view renders localized forbidden copy without stats', () => {
  const en = renderLocale(
    'en',
    '/admin',
    <AdminStatsView state={{ status: 'forbidden' }} onRetry={() => {}} />
  );
  expect(en).toContain('You do not have access to this page.');
  expect(en).not.toContain('2026-01-15');
  expect(en).not.toContain('Total:');
  const zh = renderLocale(
    'zh-CN',
    '/zh-CN/admin',
    <AdminStatsView state={{ status: 'forbidden' }} onRetry={() => {}} />
  );
  expect(zh).toContain('后台');
  expect(zh).toContain('你没有权限访问此页面。');
  expect(zh).not.toContain('2026-01-15');
});

test('admin redirect state renders no page content', () => {
  const html = renderLocale(
    'en',
    '/admin',
    <AdminStatsView
      state={{ status: 'redirect', url: '/login?next=%2Fadmin' }}
      onRetry={() => {}}
    />
  );
  expect(html).toBe('');
  expect(messages['zh-CN'].account.admin.forbidden).toBe(
    '你没有权限访问此页面。'
  );
});
