import {
  type AccountErrorCode,
  AccountRequestError,
  downloadWithTicket,
  fetchPurchases,
  type Purchase,
  requestTicket,
} from './account-api.ts';
import {
  beginSessionQuery,
  getSessionIdentity,
  isSessionQueryCurrent,
  onPrivateSnapshotReset,
  type SessionQueryTicket,
} from './session-module.ts';

export type PurchasesState = {
  userId: string | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  items: Purchase[];
  error: AccountErrorCode | null;
  busyOrderId: string | null;
  downloadError: AccountErrorCode | null;
};

const empty: PurchasesState = {
  userId: null,
  status: 'idle',
  items: [],
  error: null,
  busyOrderId: null,
  downloadError: null,
};

let state = empty;
const listeners = new Set<() => void>();

/** A payment is usually confirmed within seconds. After a minute, mail does it. */
const checkEveryMs = 2_500;
const maxChecks = 24;
let checks = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function publish(patch: Partial<PurchasesState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

export function getPurchasesSnapshot() {
  return state;
}

export function getPurchasesServerSnapshot() {
  return empty;
}

function isCurrentPurchase(ticket: SessionQueryTicket, userId: string) {
  return isSessionQueryCurrent(ticket) && state.userId === userId;
}

/** Looks again while an order waits for its payment and somebody is watching. */
function watchPending(userId: string) {
  clearTimeout(timer);
  const pending = state.items.some(({ status }) => status === 'pending');
  if (!pending || !listeners.size || checks >= maxChecks) return;
  timer = setTimeout(() => void lookAgain(userId), checkEveryMs);
}

async function lookAgain(userId: string) {
  if (state.userId !== userId || state.status !== 'ready') return;
  checks += 1;
  const ticket = beginSessionQuery('purchases');
  try {
    const items = await fetchPurchases();
    if (isCurrentPurchase(ticket, userId)) publish({ items });
  } catch {
    // The list on the page is still right. The next look may work.
  }
  if (isSessionQueryCurrent(ticket)) watchPending(userId);
}

/** Back from the payment page in another tab. */
function onFocus() {
  if (!state.userId || !state.items.some((item) => item.status === 'pending'))
    return;
  checks = 0;
  void lookAgain(state.userId);
}

async function load(userId: string) {
  const ticket = beginSessionQuery('purchases');
  publish({
    userId,
    status: 'loading',
    items: state.userId === userId ? state.items : [],
    error: null,
    downloadError: null,
  });
  try {
    const items = await fetchPurchases();
    if (!isCurrentPurchase(ticket, userId)) return;
    publish({ status: 'ready', items });
    checks = 0;
    watchPending(userId);
  } catch (error) {
    if (!isCurrentPurchase(ticket, userId)) return;
    publish({
      status: 'error',
      error:
        error instanceof AccountRequestError
          ? error.code
          : 'purchasesLoadFailed',
    });
  }
}

function resetPurchasesProjection() {
  state = {
    userId: null,
    status: 'idle',
    items: [],
    error: null,
    busyOrderId: null,
    downloadError: null,
  };
  for (const listener of listeners) listener();
}

onPrivateSnapshotReset(resetPurchasesProjection);

function isSameSession(generation: number, userId: string | null) {
  const current = getSessionIdentity();
  return current.generation === generation && current.userId === userId;
}

export function retryPurchases(userId: string) {
  void load(userId);
}

export function subscribePurchases(listener: () => void, userId: string) {
  listeners.add(listener);
  if (listeners.size === 1) globalThis.addEventListener?.('focus', onFocus);
  if (state.userId !== userId || state.status === 'idle') void load(userId);
  else watchPending(userId);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    globalThis.removeEventListener?.('focus', onFocus);
    clearTimeout(timer);
  };
}

function saveBlob(blob: Blob, orderId: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `heroui-editor-pro-${orderId.slice(0, 8)}.zip`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadOrder(orderId: string) {
  const generation = getSessionIdentity().generation;
  const userId = getSessionIdentity().userId;
  publish({ busyOrderId: orderId, downloadError: null });
  try {
    const ticket = await requestTicket(orderId);
    const blob = await downloadWithTicket(ticket);
    if (!isSameSession(generation, userId)) return;
    saveBlob(blob, orderId);
    publish({ busyOrderId: null });
  } catch (error) {
    if (!isSameSession(generation, userId)) return;
    publish({
      busyOrderId: null,
      downloadError:
        error instanceof AccountRequestError ? error.code : 'downloadFailed',
    });
  }
}
