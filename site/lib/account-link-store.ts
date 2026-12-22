import type { Locale } from '../i18n/config.ts';
import {
  type AccessError,
  accountAccess,
  type LinkPurpose,
} from './account-access-api.ts';
import { reloadOverview } from './account-overview-store.ts';
import { getAuthSnapshot, refreshAuth, subscribeAuth } from './auth-store.ts';

export type LinkState = {
  step: 'checking' | 'none' | 'ready' | 'working' | 'failed' | 'done';
  purpose?: LinkPurpose;
  newEmail?: string;
  sentTo?: string;
  error?: AccessError;
};

const storageKey = 'heroui-editor:account-link';
const initial: LinkState = { step: 'checking' };
/** The same link fails the same way every time, so it is not kept. */
const deadStates = {
  used: 'linkUsed',
  expired: 'linkExpired',
  invalid: 'linkInvalid',
} as const;
const deadLinks: AccessError[] = Object.values(deadStates);

let state = initial;
let token = '';
let run = 0;
const listeners = new Set<() => void>();

function publish(next: LinkState) {
  state = next;
  for (const listener of listeners) listener();
}

function stored(value?: string | null) {
  try {
    if (value === undefined) return sessionStorage.getItem(storageKey) ?? '';
    if (value) sessionStorage.setItem(storageKey, value);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Without storage the link still works until the page is left.
  }
  return '';
}

/**
 * The token leaves the address bar at once. It stays in this tab, because a
 * confirmation may have to go through the sign-in page first.
 */
function takeToken() {
  const path = window.location.pathname;
  const fromUrl = window.location.hash.slice(1);
  if (fromUrl) {
    stored(path + '#' + fromUrl);
    window.history.replaceState(
      window.history.state,
      '',
      path + window.location.search
    );
    return fromUrl;
  }
  const [owner, kept = ''] = stored().split('#');
  return owner.replace(/^\/zh-CN/, '') === path.replace(/^\/zh-CN/, '')
    ? kept
    : '';
}

function fail(error: AccessError) {
  if (deadLinks.includes(error)) stored(null);
  publish({ ...state, step: 'failed', error });
}

function whenAuthKnown() {
  if (getAuthSnapshot().status !== 'loading') return Promise.resolve();
  return new Promise<void>((resolve) => {
    const stop = subscribeAuth(() => {
      if (getAuthSnapshot().status === 'loading') return;
      stop();
      resolve();
    });
  });
}

export async function checkLink(locale: Locale) {
  run += 1;
  const current = run;
  token = takeToken();
  if (!token) return publish({ step: 'none' });
  publish(initial);
  const result = await accountAccess.link(token);
  if (current !== run) return;
  if (!result.ok) return fail(result.error);
  const link = result.data;
  if (link.state !== 'ready') return fail(deadStates[link.state]);
  const { purpose, newEmail } = link;
  // Handing the account to another address is the one step that asks first.
  if (purpose === 'confirm' || purpose === 'change-to') {
    await whenAuthKnown();
    if (current !== run) return;
    if (getAuthSnapshot().user) {
      state = { step: 'checking', purpose, newEmail };
      return confirmLink(locale);
    }
  }
  publish({ step: 'ready', purpose, newEmail });
}

export async function confirmLink(locale: Locale) {
  const current = run;
  if (state.step !== 'checking') publish({ ...state, step: 'working' });
  const result = await accountAccess.confirm(token, locale);
  if (current !== run) return;
  if (!result.ok) {
    if (result.error === 'signInFirst') {
      void refreshAuth();
      return publish({ ...state, step: 'ready', error: undefined });
    }
    return fail(result.error);
  }
  stored(null);
  await Promise.all([refreshAuth(), reloadOverview()]);
  publish({ ...state, step: 'done', sentTo: result.data.sentTo });
}

export async function resetPassword(password: string) {
  const current = run;
  publish({ ...state, step: 'working', error: undefined });
  const result = await accountAccess.reset(token, password);
  if (current !== run) return;
  if (!result.ok) {
    if (deadLinks.includes(result.error)) return fail(result.error);
    return publish({ ...state, step: 'ready', error: result.error });
  }
  stored(null);
  await refreshAuth();
  publish({ ...state, step: 'done' });
}

const starts = new Map<Locale, (listener: () => void) => () => void>();

/** One stable subscribe function per language. */
export function linkSubscription(locale: Locale) {
  const known = starts.get(locale);
  if (known) return known;
  const again = () => {
    // Another link pasted into the same tab only changes the hash.
    if (window.location.hash) void checkLink(locale);
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    if (listeners.size === 1) {
      void checkLink(locale);
      window.addEventListener('hashchange', again);
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size) return;
      window.removeEventListener('hashchange', again);
      run += 1;
      state = initial;
    };
  };
  starts.set(locale, subscribe);
  return subscribe;
}

export function getLink() {
  return state;
}

export function getServerLink() {
  return initial;
}
