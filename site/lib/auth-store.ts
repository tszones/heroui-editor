import {
  fetchSession,
  type SessionUser,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  startGithubSignIn,
} from './account-api.ts';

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
  try {
    const user = await fetchSession();
    publish(
      user
        ? { status: 'authenticated', user }
        : { status: 'anonymous', user: null }
    );
  } catch {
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
  password: string
) {
  const result = await signUpWithEmail(name, email, password);
  if (result.ok) await refreshAuth();
  return result;
}

export async function signOut() {
  try {
    await signOutAccount();
  } finally {
    publish({ status: 'anonymous', user: null });
  }
}

export async function githubSignIn(callbackURL: string) {
  return startGithubSignIn(callbackURL);
}

/** Test-only session replacement. Does not call the network. */
export function replaceAuthStateForTests(next: AuthState) {
  started = true;
  publish(next);
}

if (typeof window !== 'undefined') ensureAuth();
