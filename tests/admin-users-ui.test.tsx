import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { AdminUserDetail } from '../site/components/admin-user-detail.tsx';
import { AdminUserAvatar } from '../site/components/admin-users-table.tsx';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { type AdminUserList, fetchAdminStats } from '../site/lib/admin-api.ts';
import {
  type AdminSection,
  formatAdminAmount,
} from '../site/lib/admin-overview.ts';
import type { AdminStatsState } from '../site/lib/admin-stats-store.ts';
import { AdminStatsView } from '../site/pages/admin.tsx';

const stats = {
  timezone: 'Asia/Shanghai',
  total: 2,
  days: [{ date: '2026-01-15', count: 2 }],
};
const purchasedAt = Date.parse('2026-01-14T16:30:00.000Z');
const userList: AdminUserList = {
  total: 123,
  paidTotal: 1,
  users: [
    {
      id: 'mina',
      name: 'Mina Chen',
      email: 'mina@example.test',
      image: '/mina.png',
      provider: 'github',
      createdAt: purchasedAt,
      emailVerified: true,
      paid: true,
      paidOrderCount: 2,
      latestPurchase: { cents: 2900, currency: 'usd', createdAt: purchasedAt },
      isAdmin: true,
    },
    {
      id: 'alex',
      name: 'Alex Lee',
      email: 'alex@example.test',
      image: null,
      provider: 'email',
      createdAt: Date.parse('2026-01-14T15:30:00.000Z'),
      emailVerified: false,
      paid: false,
      paidOrderCount: 0,
      latestPurchase: null,
      isAdmin: false,
    },
  ],
};

function render(
  locale: 'en' | 'zh-CN',
  state: AdminStatsState,
  section: AdminSection = 'overview',
  nowMs = Date.parse('2026-01-15T04:00:00.000Z')
) {
  const path = locale === 'en' ? '/admin' : '/zh-CN/admin';
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Router base={locale === 'zh-CN' ? '/zh-CN' : ''} ssrPath={path}>
        <AdminStatsView
          state={state}
          onRetry={() => {}}
          section={section}
          nowMs={nowMs}
        />
      </Router>
    </SiteI18nProvider>
  );
}

function currentSections(html: string) {
  return [...html.matchAll(/href="#([^"]+)"[^>]*aria-current="page"/g)].map(
    (match) => match[1]
  );
}

test('user table renders localized users, avatars, methods, Shanghai times and paid state', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = render(locale, { status: 'ready', stats, userList });
    const copy = messages[locale].account.admin;
    for (const text of [
      copy.overview.title,
      copy.overview.totalUsers,
      copy.overview.paidUsers,
      copy.overview.today,
      copy.overview.last7,
      copy.users.title,
      copy.users.name,
      copy.users.email,
      copy.users.emailVerified,
      copy.users.verified,
      copy.users.unverified,
      copy.users.provider,
      copy.users.role,
      copy.users.administrator,
      copy.users.regularUser,
      copy.users.createdAt,
      copy.users.payment,
      copy.users.orders,
      copy.users.github,
      copy.users.emailProvider,
      copy.users.paid,
      copy.users.unpaid,
      copy.users.viewUser.replace('{name}', 'Mina Chen'),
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
    expect(html).toContain('min-w-[960px]');
    expect(html).not.toContain('2026-01-15');
    expect(html).not.toContain('password');
  }
});

test('user table has localized empty state and zero total', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = render(locale, {
      status: 'ready',
      stats,
      userList: { total: 0, paidTotal: 0, users: [] },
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
    paidTotal: 1,
    users: [
      {
        ...sample,
        image: '//outside.example.test/pic',
        password: 'synthetic-secret',
        accessToken: 'synthetic-access',
      },
    ],
  });
  expect(outcome).toEqual({
    kind: 'ok',
    stats,
    userList: { total: 1, paidTotal: 1, users: [{ ...sample, image: null }] },
  });
  for (const list of [
    null,
    {},
    { total: -1, paidTotal: 0, users: [] },
    { total: 1, users: [] },
    { total: 1, paidTotal: 2, users: [] },
    { total: 1, paidTotal: 1, users: [{}] },
    { total: 1, paidTotal: 1, users: [{ ...sample, provider: 'unknown' }] },
    { total: 1, paidTotal: 1, users: [{ ...sample, paid: 1 }] },
    { total: 1, paidTotal: 1, users: [{ ...sample, isAdmin: 'yes' }] },
    {
      total: 1,
      paidTotal: 1,
      users: [{ ...sample, isAdmin: undefined }],
    },
    { total: 1, paidTotal: 1, users: [{ ...sample, createdAt: 1e20 }] },
    {
      total: 1,
      paidTotal: 1,
      users: [
        { ...sample, paidOrderCount: 0, latestPurchase: sample.latestPurchase },
      ],
    },
  ])
    expect(await request(list)).toEqual({ kind: 'error' });
});

test('read-only detail shows verification, purchase amount and Shanghai time', () => {
  const sample = userList.users[0];
  if (!sample) throw new Error('missing user fixture');
  for (const locale of ['en', 'zh-CN'] as const) {
    const path = locale === 'en' ? '/admin' : '/zh-CN/admin';
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path={path}>
        <AdminUserDetail user={sample} />
      </SiteI18nProvider>
    );
    const copy = messages[locale].account.admin.users;
    expect(html).toContain(copy.verified);
    expect(html).toContain(copy.role);
    expect(html).toContain(copy.administrator);
    expect(html).not.toContain(copy.regularUser);
    expect(html).toContain(copy.latestPurchase);
    expect(html).toContain(formatAdminAmount(2900, 'usd', locale));
    expect(html).toContain('00:30');
    expect(html).not.toContain('password');
    expect(html).not.toContain('accessToken');
  }
});

test('admin shell links both locales at desktop sidebar and mobile tab widths', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const overview = render(locale, { status: 'ready', stats, userList });
    const copy = messages[locale].account.admin;
    expect(overview).toContain('data-admin-nav="sidebar"');
    expect(overview).toContain('data-admin-nav="tabs"');
    expect(overview).toContain('overflow-x-auto');
    expect(overview).toContain('min-w-0');
    expect(overview).toContain('lg:hidden');
    expect(overview).toContain('lg:flex');
    expect(overview).toContain(copy.backToSite);
    expect(currentSections(overview)).toEqual(['overview', 'overview']);
    for (const id of ['overview', 'users', 'registrations'] as const)
      expect(overview).toContain(`href="#${id}"`);
    const users = render(locale, { status: 'ready', stats, userList }, 'users');
    expect(currentSections(users)).toEqual(['users', 'users']);
    expect(users).toContain('mina@example.test');
    const daily = render(
      locale,
      { status: 'ready', stats, userList },
      'registrations'
    );
    expect(currentSections(daily)).toEqual(['registrations', 'registrations']);
    expect(daily).toContain('2026-01-15');
    expect(daily).not.toContain('mina@example.test');
    expect(daily).not.toContain('admin-users-title');
  }
});
