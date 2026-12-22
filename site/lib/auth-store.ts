import type { Locale } from '../i18n/config.ts';
import {
  fetchSession,
  type SessionUser,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  startGithubSignIn,
} from './account-api.ts';
import {
  adoptSessionUser,
  beginSessionQuery,
  forceSessionUser,
  resetSessionModuleForTests,
} from './session-module.ts';

export type AuthState = {
  status: 'loading' | 'anonymous' | 'authenticated';
  user: SessionUser | null;
};

const initialState: AuthState = { status: 'loading', user: null };
let state: AuthState = initialState;
const listeners = new Set<() => void>();
let started = false;

function publish(next: AuthState) {
  state = next;
  for (const listener of listeners) listener();
}

export function subscribeAuth(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAuthSnapshot() {
  return state;
}

export function getAuthServerSnapshot() {
  return initialState;
}

export async function refreshAuth() {
  const ticket = beginSessionQuery('auth');
  try {
    const user = await fetchSession();
    if (!adoptSessionUser(ticket, user?.id ?? null)) return;
    publish(
      user
        ? { status: 'authenticated', user }
        : { status: 'anonymous', user: null }
    );
  } catch {
    if (!adoptSessionUser(ticket, null)) return;
    publish({ status: 'anonymous', user: null });
  }
}

export function ensureAuth() {
  if (started || typeof window === 'undefined') return;
  started = true;
  if (state.status === 'loading') void refreshAuth();
}

export async function signInEmail(email: string, password: string) {
  const result = await signInWithEmail(email, password);
  if (result.ok) await refreshAuth();
  return result;
}

export async function signUpEmail(
  name: string,
  email: string,
  password: string,
  locale: Locale
) {
  const result = await signUpWithEmail(name, email, password, locale);
  if (result.ok) await refreshAuth();
  return result;
}

/** Clear local session first so a late read cannot restore it. */
export async function signOut() {
  forceSessionUser(null);
  publish({ status: 'anonymous', user: null });
  await signOutAccount().catch(() => undefined);
}

export async function githubSignIn(
  callbackURL: string,
  errorCallbackURL: string
) {
  return startGithubSignIn(callbackURL, errorCallbackURL);
}

/** Test-only session replacement. Does not call the network. */
export function replaceAuthStateForTests(next: AuthState) {
  started = true;
  forceSessionUser(next.user?.id ?? null);
  publish(next);
}

export function resetClientSessionForTests() {
  started = true;
  resetSessionModuleForTests();
  publish(initialState);
}

if (typeof window !== 'undefined') ensureAuth();
