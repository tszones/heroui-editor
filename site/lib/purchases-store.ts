import {
  type AccountErrorCode,
  AccountRequestError,
  downloadWithTicket,
  fetchPurchases,
  type Purchase,
  requestTicket,
} from './account-api.ts';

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

async function load(userId: string) {
  publish({
    userId,
    status: 'loading',
    items: state.userId === userId ? state.items : [],
    error: null,
    downloadError: null,
  });
  try {
    const items = await fetchPurchases();
    if (state.userId === userId) publish({ status: 'ready', items });
  } catch (error) {
    if (state.userId === userId)
      publish({
        status: 'error',
        error:
          error instanceof AccountRequestError
            ? error.code
            : 'purchasesLoadFailed',
      });
  }
}

export function retryPurchases(userId: string) {
  void load(userId);
}

export function subscribePurchases(listener: () => void, userId: string) {
  listeners.add(listener);
  if (state.userId !== userId || state.status === 'idle') void load(userId);
  return () => {
    listeners.delete(listener);
  };
}

function saveBlob(blob: Blob, orderId: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `heroui-editor-blocks-pro-${orderId.slice(0, 8)}.zip`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadOrder(orderId: string) {
  publish({ busyOrderId: orderId, downloadError: null });
  try {
    const ticket = await requestTicket(orderId);
    const blob = await downloadWithTicket(ticket);
    saveBlob(blob, orderId);
    publish({ busyOrderId: null });
  } catch (error) {
    publish({
      busyOrderId: null,
      downloadError:
        error instanceof AccountRequestError ? error.code : 'downloadFailed',
    });
  }
}
