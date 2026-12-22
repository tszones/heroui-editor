import { assert } from './support.mjs';

export const order = {
  orderId: 'fixture-available',
  version: '0.3.0',
  terms: 'fixture-only',
  cents: 2900,
  currency: 'usd',
  status: 'available',
  createdAt: '2026-12-20T10:00:00.000Z',
};

export const tokens = [
  {
    id: 'fixture-cli',
    name: 'Development laptop',
    kind: 'cli',
    lastUsedAt: '2026-12-20T10:30:00.000Z',
    revokedAt: null,
  },
  {
    id: 'fixture-ci',
    name: 'Release pipeline',
    kind: 'ci',
    lastUsedAt: null,
    revokedAt: null,
  },
  {
    id: 'fixture-revoked',
    name: 'Previous workstation',
    kind: 'token',
    lastUsedAt: null,
    revokedAt: '2026-12-19T10:00:00.000Z',
  },
].map((token) => ({ createdAt: '2026-12-19T09:00:00.000Z', ...token }));

async function respond(route, state) {
  const request = route.request();
  const path = new URL(request.url()).pathname;
  const json = (body, status = 200) => route.fulfill({ status, json: body });
  if (path === '/api/auth/get-session')
    return json(
      state.authenticated
        ? {
            user: {
              id: 'fixture-user',
              name: 'Demo buyer',
              email: 'buyer@example.test',
            },
          }
        : null
    );
  if (path === '/api/purchases')
    return json(
      state.failOrders ? {} : state.orders,
      state.failOrders ? 503 : 200
    );
  if (path.endsWith('/ticket')) {
    assert(
      path === '/api/purchases/fixture-available/ticket',
      'only available order requests a download'
    );
    state.ticketCount++;
    return json({ ticket: 'fixture-only-download' });
  }
  if (path === '/api/download') {
    state.downloadCount++;
    return route.fulfill({
      status: state.failDownload ? 503 : 200,
      contentType: 'application/zip',
      body: 'fixture archive bytes',
    });
  }
  if (path.endsWith('/revoke')) {
    const id = path.split('/').at(-2);
    if (state.failRevoke) return json({}, 503);
    state.revokedIds.push(id);
    state.tokens = state.tokens.map((token) =>
      token.id === id
        ? { ...token, revokedAt: '2026-12-20T11:00:00.000Z' }
        : token
    );
    return json({ ok: true });
  }
  if (path === '/api/pro/tokens' && request.method() === 'POST') {
    if (state.failCreate) return json({}, 503);
    state.createCount++;
    const tokenRecord = {
      ...tokens[1],
      id: 'fixture-created-' + state.createCount,
      name: request.postDataJSON().name ?? 'Token',
    };
    state.tokens = [tokenRecord, ...state.tokens];
    return json({ token: state.revealed, tokenRecord }, 201);
  }
  if (path === '/api/pro/tokens') {
    state.tokenReads++;
    if (state.tokenGate) await state.tokenGate;
    return json(
      state.failTokens ? {} : { tokens: state.tokens },
      state.failTokens ? 503 : 200
    );
  }
  throw new Error('Unexpected fixture request: ' + path);
}

export async function mockPurchases(page) {
  const state = {
    orders: [
      order,
      {
        ...order,
        orderId: 'fixture-expired',
        version: '0.2.1',
        status: 'expired',
        createdAt: '2026-12-18T09:00:00.000Z',
      },
    ],
    tokens: structuredClone(tokens),
    createCount: 0,
    ticketCount: 0,
    downloadCount: 0,
    tokenReads: 0,
    revokedIds: [],
    authenticated: true,
    failOrders: false,
    failTokens: false,
    failCreate: false,
    failRevoke: false,
    failDownload: false,
    tokenGate: null,
    revealed: 'fixture-only-one-time-value-for-copy-testing',
  };
  await page.addInitScript(() => {
    window.fixtureCopies = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value) => {
          window.fixtureCopies.push(value);
        },
      },
    });
  });
  await page.route('**/api/**', (route) => respond(route, state));
  return state;
}

export function labels(locale) {
  return locale === 'en'
    ? {
        orders: 'Orders',
        access: 'CLI & tokens',
        download: 'Download archive',
        name: 'Token name',
        create: 'Create token',
        copy: 'Copy token',
        revoke: 'Revoke',
        empty: 'No tokens yet.',
        unlicensed: 'No active Blocks Pro purchase.',
      }
    : {
        orders: '订单',
        access: 'CLI 与令牌',
        download: '下载压缩包',
        name: '令牌名称',
        create: '创建令牌',
        copy: '复制令牌',
        revoke: '撤销',
        empty: '还没有令牌。',
        unlicensed: '没有有效的 Blocks Pro 购买。',
      };
}
