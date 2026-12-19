import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { AdminUserAvatar } from '../site/components/admin-users-table.tsx';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { type AdminUserList, fetchAdminStats } from '../site/lib/admin-api.ts';
import type { AdminStatsState } from '../site/lib/admin-stats-store.ts';
import { AdminStatsView } from '../site/pages/admin.tsx';

const stats = {
  timezone: 'Asia/Shanghai',
  total: 2,
  days: [{ date: '2026-01-15', count: 2 }],
};
const userList: AdminUserList = {
  total: 123,
  users: [
    {
      id: 'mina',
      name: 'Mina Chen',
      email: 'mina@example.test',
      image: '/mina.png',
      provider: 'github',
      createdAt: Date.parse('2026-01-14T16:30:00.000Z'),
      paid: true,
    },
    {
      id: 'alex',
      name: 'Alex Lee',
      email: 'alex@example.test',
      image: null,
      provider: 'email',
      createdAt: Date.parse('2026-01-14T15:30:00.000Z'),
      paid: false,
    },
  ],
};

function render(locale: 'en' | 'zh-CN', state: AdminStatsState) {
  const path = locale === 'en' ? '/admin' : '/zh-CN/admin';
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Router base={locale === 'zh-CN' ? '/zh-CN' : ''} ssrPath={path}>
        <AdminStatsView state={state} onRetry={() => {}} />
      </Router>
    </SiteI18nProvider>
  );
}

test('user table renders localized users, avatars, methods, Shanghai times and paid state', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = render(locale, { status: 'ready', stats, userList });
    const copy = messages[locale].account.admin.users;
    for (const text of [
      copy.title,
      copy.name,
      copy.email,
      copy.provider,
      copy.createdAt,
      copy.payment,
      copy.github,
      copy.emailProvider,
      copy.paid,
      copy.unpaid,
      'Mina Chen',
      'Alex Lee',
      'mina@example.test',
      'alex@example.test',
      '123',
      '00:30',
      '23:30',
    ])
      expect(html).toContain(text);
    expect(html).toContain('2026-01-14T16:30:00.000Z');
    expect(html).toContain('aria-label="Mina Chen"');
    expect(html).toContain('avatar__fallback');
    expect(html).toContain('table__scroll-container');
    expect(html).toContain('min-w-[800px]');
    expect(
      html.indexOf('Daily registrations') === -1 ||
        html.indexOf('Daily registrations') < html.indexOf('admin-users-title')
    ).toBe(true);
    expect(html).not.toContain('<button');
  }
});

test('user table has localized empty state and zero total', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = render(locale, {
      status: 'ready',
      stats,
      userList: { total: 0, users: [] },
    });
    expect(html).toContain(messages[locale].account.admin.users.empty);
    expect(html).toContain(locale === 'en' ? '0 users total' : '共 0 位用户');
    expect(html).not.toContain('mina@example.test');
  }
});

test('shared loading, forbidden, error and redirect states never render the user table', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const copy = messages[locale].account.admin;
    expect(render(locale, { status: 'loading' })).toContain(copy.loading);
    expect(render(locale, { status: 'forbidden' })).toContain(copy.forbidden);
    expect(render(locale, { status: 'error' })).toContain(copy.error);
    expect(render(locale, { status: 'error' })).toContain(copy.tryAgain);
    expect(render(locale, { status: 'redirect', url: '/login' })).toBe('');
    for (const status of ['loading', 'forbidden', 'error'] as const)
      expect(render(locale, { status })).not.toContain('admin-users-title');
  }
});

test('avatar always has a fallback including unnamed users', () => {
  const sample = userList.users[0];
  if (!sample) throw new Error('missing user fixture');
  const html = renderToStaticMarkup(
    <AdminUserAvatar
      user={{ ...sample, name: '', image: 'javascript:alert(1)' }}
    />
  );
  expect(html).toContain('lucide-user-round');
  expect(html).not.toContain('javascript:');
});

test('combined response validates users and strips unsafe images and extra fields', async () => {
  async function request(list: unknown) {
    return fetchAdminStats({
      locale: 'en',
      returnPath: '/admin',
      fetcher: (async (_input: RequestInfo | URL, _init?: RequestInit) =>
        Response.json({ ...stats, userList: list })) as typeof fetch,
    });
  }
  const sample = userList.users[0];
  if (!sample) throw new Error('missing user fixture');
  const outcome = await request({
    total: 1,
    users: [
      {
        ...sample,
        image: '//outside.example.test/pic',
        password: 'synthetic-secret',
      },
    ],
  });
  expect(outcome).toEqual({
    kind: 'ok',
    stats,
    userList: { total: 1, users: [{ ...sample, image: null }] },
  });
  for (const list of [
    null,
    {},
    { total: -1, users: [] },
    { total: 1, users: [{}] },
    { total: 1, users: [{ ...sample, provider: 'unknown' }] },
    { total: 1, users: [{ ...sample, paid: 1 }] },
    { total: 1, users: [{ ...sample, createdAt: 1e20 }] },
  ])
    expect(await request(list)).toEqual({ kind: 'error' });
});
