import type { Locale } from '../i18n/config.ts';
import {
  type AdminStatsOutcome,
  type AdminUserList,
  fetchAdminStats,
  type RegistrationStats,
} from './admin-api.ts';
import { sessionFetch } from './session-fetch.ts';
import {
  beginSessionQuery,
  expireSessionQuery,
  getSessionIdentity,
  isSessionQueryCurrent,
  onPrivateSnapshotReset,
} from './session-module.ts';
import { setCounted } from './visits.ts';

export type AdminStatsState =
  | { status: 'loading' }
  | { status: 'ready'; stats: RegistrationStats; userList: AdminUserList }
  | { status: 'forbidden' }
  | { status: 'error' }
  | { status: 'redirect'; url: string };

const initialState: AdminStatsState = { status: 'loading' };
let state: AdminStatsState = initialState;
const listeners = new Set<() => void>();
let lastRequest: { locale: Locale; returnPath: string } | null = null;

function publish(next: AdminStatsState) {
  state = next;
  for (const listener of listeners) listener();
}

function outcomeState(outcome: AdminStatsOutcome): AdminStatsState {
  if (outcome.kind === 'ok')
    return {
      status: 'ready',
      stats: outcome.stats,
      userList: outcome.userList,
    };
  if (outcome.kind === 'redirect')
    return { status: 'redirect', url: outcome.url };
  return { status: outcome.kind };
}

async function load(locale: Locale, returnPath: string) {
  lastRequest = { locale, returnPath };
  const ticket = beginSessionQuery('admin');
  publish({ status: 'loading' });
  const outcome = await fetchAdminStats({
    locale,
    returnPath,
    fetcher: sessionFetch,
  });
  if (!isSessionQueryCurrent(ticket)) return;
  // Whoever runs the site is not a visitor, also not on the other pages.
  if (outcome.kind === 'ok') setCounted(false);
  publish(outcomeState(outcome));
}

function resetAdminProjection() {
  const request = lastRequest;
  lastRequest = null;
  state = initialState;
  for (const listener of listeners) listener();
  if (
    listeners.size > 0 &&
    request &&
    getSessionIdentity().status !== 'loading'
  ) {
    void load(request.locale, request.returnPath);
  }
}

onPrivateSnapshotReset(resetAdminProjection);

export function subscribeAdminStats(
  listener: () => void,
  locale: Locale,
  returnPath: string
) {
  listeners.add(listener);
  void load(locale, returnPath);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      expireSessionQuery('admin');
      state = initialState;
      lastRequest = null;
    }
  };
}

export function retryAdminStats(locale: Locale, returnPath: string) {
  void load(locale, returnPath);
}

export function getAdminStatsSnapshot() {
  return state;
}

export function getAdminStatsServerSnapshot() {
  return initialState;
}
