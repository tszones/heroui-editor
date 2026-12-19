import type { Locale } from '../i18n/config.ts';
import {
  type AdminStatsOutcome,
  type AdminUserList,
  fetchAdminStats,
  type RegistrationStats,
} from './admin-api.ts';

export type AdminStatsState =
  | { status: 'loading' }
  | { status: 'ready'; stats: RegistrationStats; userList: AdminUserList }
  | { status: 'forbidden' }
  | { status: 'error' }
  | { status: 'redirect'; url: string };

const initialState: AdminStatsState = { status: 'loading' };
let state: AdminStatsState = initialState;
const listeners = new Set<() => void>();
let requestId = 0;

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
  const id = ++requestId;
  publish({ status: 'loading' });
  const outcome = await fetchAdminStats({ locale, returnPath });
  if (id !== requestId) return;
  publish(outcomeState(outcome));
}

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
      requestId += 1;
      state = initialState;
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
