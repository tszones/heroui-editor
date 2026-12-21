import { afterEach, beforeEach, expect, test } from 'bun:test';
import type { SessionUser } from '../site/lib/account-api.ts';
import {
  getAdminStatsSnapshot,
  retryAdminStats,
  subscribeAdminStats,
} from '../site/lib/admin-stats-store.ts';
import {
  type AuthState,
  getAuthSnapshot,
  refreshAuth,
  replaceAuthStateForTests,
  resetClientSessionForTests,
  signInEmail,
  signOut,
} from '../site/lib/auth-store.ts';
import {
  getPurchasesSnapshot,
  retryPurchases,
  subscribePurchases,
} from '../site/lib/purchases-store.ts';
import { setSessionFetchAdapterForTests } from '../site/lib/session-fetch.ts';

type PendingFetch = {
  url: string;
  resolve: (response: Response) => void;
};

const userList = { total: 0, paidTotal: 0, users: [] };

function user(id: string): SessionUser {
  return {
    id,
    name: `User ${id}`,
    email: `${id}@example.test`,
  };
}

function authenticated(id: string): AuthState {
  return { status: 'authenticated', user: user(id) };
}

function sessionBody(next: SessionUser | null) {
  return Response.json(next ? { user: next } : null);
}

function order(orderId: string) {
  return {
    orderId,
    version: '1.0.0',
    terms: '2026-01',
    cents: 100,
    currency: 'usd',
    status: 'available',
    createdAt: '2026-01-15T00:00:00.000Z',
  };
}

function adminBody(total: number) {
  return Response.json({
    timezone: 'Asia/Shanghai',
    total,
    days: [{ date: '2026-01-15', count: total }],
    userList,
  });
}

function installFetchQueue() {
  const pending: PendingFetch[] = [];
  setSessionFetchAdapterForTests((input) => {
    const url = String(input);
    return new Promise((resolve) => {
      pending.push({ url, resolve });
    });
  });
  function matching(part: string) {
    return pending
      .map((entry, index) => ({ entry, index }))
      .filter((item) => item.entry.url.includes(part));
  }
  function takeAt(part: string, fromEnd: boolean) {
    const matches = matching(part);
    const match = fromEnd ? matches[matches.length - 1] : matches[0];
    if (!match) {
      throw new Error(
        `missing ${part}; saw ${pending.map((entry) => entry.url).join(', ')}`
      );
    }
    pending.splice(match.index, 1);
    return match.entry;
  }
  return {
    pending,
    take: (part: string) => takeAt(part, false),
    takeLast: (part: string) => takeAt(part, true),
  };
}

async function waitFor(
  queue: { pending: PendingFetch[] },
  part: string,
  count: number
) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const seen = queue.pending.filter((entry) => entry.url.includes(part));
    if (seen.length >= count) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error(`timed out waiting for ${count} ${part}`);
}

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  resetClientSessionForTests();
});

afterEach(() => {
  resetClientSessionForTests();
});

test('an older refresh does not overwrite a newer session', async () => {
  const queue = installFetchQueue();
  replaceAuthStateForTests(authenticated('a'));
  const older = refreshAuth();
  const newer = refreshAuth();
  await waitFor(queue, '/api/auth/get-session', 2);
  queue.takeLast('/api/auth/get-session').resolve(sessionBody(user('b')));
  await newer;
  expect(getAuthSnapshot().user?.id).toBe('b');
  queue.take('/api/auth/get-session').resolve(sessionBody(user('a')));
  await older;
  expect(getAuthSnapshot()).toEqual({
    status: 'authenticated',
    user: user('b'),
  });
});

test('a late refresh does not overwrite a newer login', async () => {
  const queue = installFetchQueue();
  const older = refreshAuth();
  const login = signInEmail('b@example.test', 'secret');
  queue.take('/api/auth/sign-in/email').resolve(Response.json({}));
  await waitFor(queue, '/api/auth/get-session', 2);
  queue.takeLast('/api/auth/get-session').resolve(sessionBody(user('b')));
  await login;
  expect(getAuthSnapshot().user?.id).toBe('b');
  queue.take('/api/auth/get-session').resolve(sessionBody(user('a')));
  await older;
  expect(getAuthSnapshot().user?.id).toBe('b');
});

test('a rejected late refresh does not clear a newer login', async () => {
  const queue = installFetchQueue();
  const older = refreshAuth();
  const login = signInEmail('b@example.test', 'secret');
  queue.take('/api/auth/sign-in/email').resolve(Response.json({}));
  await waitFor(queue, '/api/auth/get-session', 2);
  queue.takeLast('/api/auth/get-session').resolve(sessionBody(user('b')));
  await login;
  queue
    .take('/api/auth/get-session')
    .resolve(new Response('no', { status: 500 }));
  await older;
  expect(getAuthSnapshot().user?.id).toBe('b');
});

test('same-account purchase retries keep the newest response', async () => {
  const queue = installFetchQueue();
  replaceAuthStateForTests(authenticated('a'));
  const stop = subscribePurchases(() => undefined, 'a');
  try {
    const first = queue.take('/api/purchases');
    retryPurchases('a');
    const second = queue.take('/api/purchases');
    second.resolve(Response.json([order('new')]));
    await flush();
    expect(getPurchasesSnapshot().items.map((item) => item.orderId)).toEqual([
      'new',
    ]);
    first.resolve(Response.json([order('old')]));
    await flush();
    expect(getPurchasesSnapshot().items.map((item) => item.orderId)).toEqual([
      'new',
    ]);
    expect(getPurchasesSnapshot().status).toBe('ready');
  } finally {
    stop();
  }
});

test('same-account admin retries keep the newest response', async () => {
  const queue = installFetchQueue();
  replaceAuthStateForTests(authenticated('a'));
  const stop = subscribeAdminStats(() => undefined, 'en', '/admin');
  try {
    const first = queue.take('/api/admin/stats');
    retryAdminStats('en', '/admin');
    const second = queue.take('/api/admin/stats');
    second.resolve(adminBody(2));
    await flush();
    expect(getAdminStatsSnapshot()).toMatchObject({
      status: 'ready',
      stats: { total: 2 },
    });
    first.resolve(adminBody(1));
    await flush();
    expect(getAdminStatsSnapshot()).toMatchObject({
      status: 'ready',
      stats: { total: 2 },
    });
  } finally {
    stop();
  }
});

test('switching accounts clears purchases and admin snapshots', async () => {
  const queue = installFetchQueue();
  replaceAuthStateForTests(authenticated('a'));
  const stopPurchases = subscribePurchases(() => undefined, 'a');
  const stopAdmin = subscribeAdminStats(() => undefined, 'en', '/admin');
  try {
    queue.take('/api/purchases').resolve(Response.json([order('old')]));
    queue.take('/api/admin/stats').resolve(adminBody(3));
    await flush();
    expect(getPurchasesSnapshot().items).toHaveLength(1);
    expect(getAdminStatsSnapshot()).toMatchObject({
      status: 'ready',
      stats: { total: 3 },
    });
    retryPurchases('a');
    const stalePurchases = queue.take('/api/purchases');
    retryAdminStats('en', '/admin');
    const staleAdmin = queue.take('/api/admin/stats');
    replaceAuthStateForTests(authenticated('b'));
    expect(getPurchasesSnapshot().items).toEqual([]);
    expect(getPurchasesSnapshot().userId).toBeNull();
    expect(getAdminStatsSnapshot().status).toBe('loading');
    stalePurchases.resolve(Response.json([order('stale')]));
    staleAdmin.resolve(adminBody(99));
    await flush();
    expect(getPurchasesSnapshot().items).toEqual([]);
    expect(getAdminStatsSnapshot().status).toBe('loading');
    queue.take('/api/admin/stats').resolve(adminBody(1));
    await flush();
    const admin = getAdminStatsSnapshot();
    expect(admin.status).toBe('ready');
    if (admin.status === 'ready') expect(admin.stats.total).toBe(1);
  } finally {
    stopPurchases();
    stopAdmin();
  }
});

test('signing out clears private snapshots and ignores late responses', async () => {
  const queue = installFetchQueue();
  replaceAuthStateForTests(authenticated('a'));
  const stopPurchases = subscribePurchases(() => undefined, 'a');
  const stopAdmin = subscribeAdminStats(() => undefined, 'en', '/admin');
  try {
    queue.take('/api/purchases').resolve(Response.json([order('kept')]));
    queue.take('/api/admin/stats').resolve(adminBody(4));
    await flush();
    retryPurchases('a');
    const latePurchases = queue.take('/api/purchases');
    const signingOut = signOut();
    expect(getAuthSnapshot()).toEqual({ status: 'anonymous', user: null });
    expect(getPurchasesSnapshot().items).toEqual([]);
    expect(getAdminStatsSnapshot().status).toBe('loading');
    latePurchases.resolve(Response.json([order('stale')]));
    await flush();
    expect(getPurchasesSnapshot().items).toEqual([]);
    queue
      .take('/api/admin/stats')
      .resolve(Response.json({ error: 'Unauthorized' }, { status: 401 }));
    await flush();
    expect(getAdminStatsSnapshot()).toEqual({
      status: 'redirect',
      url: '/login?next=%2Fadmin',
    });
    queue
      .take('/api/auth/sign-out')
      .resolve(new Response(null, { status: 200 }));
    await signingOut;
    expect(getAuthSnapshot().status).toBe('anonymous');
    expect(getPurchasesSnapshot().items).toEqual([]);
  } finally {
    stopPurchases();
    stopAdmin();
  }
});

test('refreshing the same account keeps purchases and admin snapshots', async () => {
  const queue = installFetchQueue();
  replaceAuthStateForTests(authenticated('a'));
  const stopPurchases = subscribePurchases(() => undefined, 'a');
  const stopAdmin = subscribeAdminStats(() => undefined, 'en', '/admin');
  try {
    queue.take('/api/purchases').resolve(Response.json([order('kept')]));
    queue.take('/api/admin/stats').resolve(adminBody(4));
    await flush();
    const refresh = refreshAuth();
    queue.take('/api/auth/get-session').resolve(sessionBody(user('a')));
    await refresh;
    expect(getAuthSnapshot().user?.id).toBe('a');
    expect(getPurchasesSnapshot().items.map((item) => item.orderId)).toEqual([
      'kept',
    ]);
    expect(getAdminStatsSnapshot()).toMatchObject({
      status: 'ready',
      stats: { total: 4 },
    });
    expect(queue.pending).toEqual([]);
  } finally {
    stopPurchases();
    stopAdmin();
  }
});
