import {
  type AccessError,
  type AccountOverview,
  accountAccess,
} from './account-access-api.ts';
import { getAuthSnapshot, refreshAuth } from './auth-store.ts';
import {
  beginSessionQuery,
  isSessionQueryCurrent,
  onPrivateSnapshotReset,
} from './session-module.ts';

export type OverviewState = {
  value: AccountOverview | null;
  error: AccessError | null;
};

const initial: OverviewState = { value: null, error: null };
let state = initial;
const listeners = new Set<() => void>();

function publish(next: OverviewState) {
  state = next;
  for (const listener of listeners) listener();
}

export async function reloadOverview() {
  const ticket = beginSessionQuery('account');
  const result = await accountAccess.overview();
  if (!isSessionQueryCurrent(ticket)) return;
  if (!result.ok) {
    // A failed refresh keeps what is already on the page.
    if (!state.value) publish({ value: null, error: result.error });
    if (result.error === 'signInFirst') void refreshAuth();
    return;
  }
  publish({ value: result.data, error: null });
  const { user } = getAuthSnapshot();
  if (
    user &&
    (user.email !== result.data.email ||
      user.emailVerified !== result.data.confirmed)
  )
    void refreshAuth();
}

// Links are often opened in another tab, so coming back looks again.
function reloadWhenVisible() {
  if (document.visibilityState === 'visible') void reloadOverview();
}

export function subscribeOverview(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void reloadOverview();
    window.addEventListener('focus', reloadWhenVisible);
    document.addEventListener('visibilitychange', reloadWhenVisible);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.removeEventListener('focus', reloadWhenVisible);
    document.removeEventListener('visibilitychange', reloadWhenVisible);
  };
}

export function getOverview() {
  return state;
}

export function getServerOverview() {
  return initial;
}

onPrivateSnapshotReset(() => {
  if (state === initial) return;
  publish(initial);
  if (listeners.size) void reloadOverview();
});
