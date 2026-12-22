/**
 * Session module. Identity generation, stale-result discard, and private
 * snapshot invalidation live here. Auth, purchases, and admin keep their own
 * projections. Network access goes through the fetch adapter.
 */
import { setSessionFetchAdapterForTests } from './session-fetch.ts';

export type SessionStatus = 'loading' | 'anonymous' | 'authenticated';

export type SessionIdentity = {
  generation: number;
  status: SessionStatus;
  userId: string | null;
};

export type SessionQueryScope = 'auth' | 'account' | 'purchases' | 'admin';

export type SessionQueryTicket = {
  scope: SessionQueryScope;
  generation: number;
  request: number;
};

type Identity = {
  status: SessionStatus;
  userId: string | null;
};

const requestSeq: Record<SessionQueryScope, number> = {
  auth: 0,
  account: 0,
  purchases: 0,
  admin: 0,
};

let generation = 0;
let identity: Identity = { status: 'loading', userId: null };
const resets = new Set<() => void>();

export function getSessionIdentity(): SessionIdentity {
  return {
    generation,
    status: identity.status,
    userId: identity.userId,
  };
}

export function beginSessionQuery(
  scope: SessionQueryScope
): SessionQueryTicket {
  const request = ++requestSeq[scope];
  return { scope, generation, request };
}

export function isSessionQueryCurrent(ticket: SessionQueryTicket) {
  return (
    ticket.generation === generation &&
    ticket.request === requestSeq[ticket.scope]
  );
}

/** Drop in-flight reads for one projection without changing identity. */
export function expireSessionQuery(scope: SessionQueryScope) {
  requestSeq[scope] += 1;
}

export function onPrivateSnapshotReset(reset: () => void) {
  resets.add(reset);
  return () => {
    resets.delete(reset);
  };
}

function identitiesDiffer(prev: Identity, next: Identity) {
  // The first observation only establishes who is signed in. It must not drop
  // private reads that already started beside the initial session refresh.
  if (prev.status === 'loading') return false;
  return prev.status !== next.status || prev.userId !== next.userId;
}

function invalidatePrivateSnapshots() {
  for (const reset of resets) reset();
}

function commitIdentity(next: Identity) {
  const prev = identity;
  identity = next;
  if (!identitiesDiffer(prev, next)) return;
  generation += 1;
  invalidatePrivateSnapshots();
}

/** Apply a session read. Returns false when a newer read or identity won. */
export function adoptSessionUser(
  ticket: SessionQueryTicket,
  userId: string | null
) {
  if (!isSessionQueryCurrent(ticket)) return false;
  commitIdentity({
    status: userId ? 'authenticated' : 'anonymous',
    userId,
  });
  return true;
}

/** Logout and test replacement. Supersedes in-flight auth reads immediately. */
export function forceSessionUser(userId: string | null) {
  expireSessionQuery('auth');
  commitIdentity({
    status: userId ? 'authenticated' : 'anonymous',
    userId,
  });
}

export function resetSessionModuleForTests() {
  generation = 0;
  identity = { status: 'loading', userId: null };
  requestSeq.auth = 0;
  requestSeq.account = 0;
  requestSeq.purchases = 0;
  requestSeq.admin = 0;
  setSessionFetchAdapterForTests();
  invalidatePrivateSnapshots();
}
