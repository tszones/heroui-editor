import type { Purchase } from './account-api.ts';
import { sessionFetch } from './session-fetch.ts';

export const proUpdateWindowMs = 365 * 24 * 60 * 60 * 1000;

export type ProTokenKind = 'cli' | 'ci' | 'token';

export type ProToken = {
  id: string;
  name: string;
  kind: ProTokenKind;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

export type ProTokenError = 'load' | 'create' | 'revoke' | 'name' | 'network';

export class ProTokenRequestError extends Error {
  code: ProTokenError;
  constructor(code: ProTokenError) {
    super(code);
    this.name = 'ProTokenRequestError';
    this.code = code;
  }
}

export function activeLicenseUntil(items: Purchase[]) {
  let latest = 0;
  for (const item of items) {
    if (item.status !== 'available' || !item.createdAt) continue;
    const created = Date.parse(item.createdAt);
    if (Number.isFinite(created) && created > latest) latest = created;
  }
  if (!latest) return null;
  return new Date(latest + proUpdateWindowMs).toISOString();
}

async function postJson(path: string, body: unknown) {
  return sessionFetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function fetchProTokens() {
  const response = await sessionFetch('/api/pro/tokens', {
    credentials: 'include',
  });
  if (!response.ok) throw new ProTokenRequestError('load');
  const body = (await response.json()) as { tokens?: ProToken[] };
  return body.tokens ?? [];
}

export async function createProToken(name?: string) {
  const trimmed = name?.trim() ?? '';
  if ([...trimmed].length > 64) throw new ProTokenRequestError('name');
  const response = await postJson(
    '/api/pro/tokens',
    trimmed ? { name: trimmed } : {}
  );
  if (!response.ok) throw new ProTokenRequestError('create');
  return (await response.json()) as { token: string; tokenRecord: ProToken };
}

export async function revokeProToken(id: string) {
  const response = await postJson('/api/pro/tokens/' + id + '/revoke', {});
  if (!response.ok) throw new ProTokenRequestError('revoke');
}

export type CliAuthError = 'invalid' | 'expired' | 'used' | 'network';

export async function approveCliDevice(userCode: string): Promise<void> {
  let response: Response;
  try {
    response = await postJson('/api/cli/device/approve', { userCode });
  } catch {
    throw new ProTokenRequestError('network') as Error;
  }
  if (response.ok) return;
  let code = '';
  try {
    code = ((await response.json()) as { code?: string }).code ?? '';
  } catch {
    code = '';
  }
  if (code === 'expired') throw new Error('expired');
  if (code === 'already_redeemed' || code === 'already_approved')
    throw new Error('used');
  if (code === 'invalid' || code === 'not_found' || response.status === 404)
    throw new Error('invalid');
  throw new Error('network');
}
