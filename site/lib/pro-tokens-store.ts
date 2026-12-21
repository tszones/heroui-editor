import {
  createProToken,
  fetchProTokens,
  type ProToken,
  type ProTokenError,
  ProTokenRequestError,
  revokeProToken,
} from './pro-tokens-api.ts';

type TokenError = Exclude<ProTokenError, 'network'>;
type Status = 'idle' | 'loading' | 'ready' | 'error';

export type ProTokenState = {
  userId: string | null;
  status: Status;
  tokens: ProToken[];
  error: TokenError | null;
  revealed: string | null;
  name: string;
  busy: boolean;
};

const empty: ProTokenState = {
  userId: null,
  status: 'idle',
  tokens: [],
  error: null,
  revealed: null,
  name: '',
  busy: false,
};

let state = empty;
let request = 0;
const listeners = new Set<() => void>();

function publish(patch: Partial<ProTokenState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function failureCode(error: unknown, fallback: TokenError): TokenError {
  if (error instanceof ProTokenRequestError && error.code !== 'network')
    return error.code;
  return fallback;
}

async function load(userId: string) {
  const current = ++request;
  const sameUser = state.userId === userId;
  publish({
    userId,
    status: 'loading',
    tokens: sameUser ? state.tokens : [],
    revealed: sameUser ? state.revealed : null,
    name: sameUser ? state.name : '',
    error: null,
  });
  try {
    const tokens = await fetchProTokens();
    if (current !== request) return;
    publish({ status: 'ready', tokens });
  } catch (error) {
    if (current !== request) return;
    publish({ status: 'error', error: failureCode(error, 'load') });
  }
}

export function getProTokensSnapshot() {
  return state;
}

export function getProTokensServerSnapshot() {
  return empty;
}

export function subscribeProTokens(listener: () => void, userId: string) {
  listeners.add(listener);
  if (state.userId !== userId || state.status === 'idle') void load(userId);
  return () => {
    listeners.delete(listener);
  };
}

export function setProTokenName(name: string) {
  publish({ name });
}

export async function submitProToken(userId: string) {
  if (state.busy || state.userId !== userId) return;
  publish({ busy: true, error: null });
  try {
    const created = await createProToken(state.name);
    publish({ revealed: created.token, name: '', busy: false });
    await load(userId);
  } catch (error) {
    publish({ busy: false, error: failureCode(error, 'create') });
  }
}

export async function revokeListedToken(userId: string, id: string) {
  if (state.userId !== userId) return;
  publish({ error: null });
  try {
    await revokeProToken(id);
    await load(userId);
  } catch (error) {
    publish({ error: failureCode(error, 'revoke') });
  }
}
