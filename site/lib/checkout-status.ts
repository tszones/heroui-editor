export type CheckoutStatus =
  | 'loading'
  | 'disabled'
  | 'unknown'
  | 'test'
  | 'live';

/** No credentials or Stripe identifiers cross this public boundary. */
export async function fetchCheckoutStatus(
  fetcher: typeof fetch = fetch
): Promise<CheckoutStatus> {
  try {
    const response = await fetcher('/api/checkout/config', {
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(6_000),
    });
    if (!response.ok) return 'unknown';
    const body: unknown = await response.json();
    if (!body || typeof body !== 'object') return 'unknown';
    if (!('checkoutEnabled' in body)) return 'unknown';
    if (body.checkoutEnabled === false) return 'disabled';
    if (body.checkoutEnabled !== true || !('stripeTestMode' in body))
      return 'unknown';
    if (body.stripeTestMode === true) return 'test';
    if (body.stripeTestMode === false) return 'live';
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

let state: CheckoutStatus = 'loading';
let requestId = 0;
const listeners = new Set<() => void>();

function publish(next: CheckoutStatus) {
  state = next;
  for (const listener of listeners) listener();
}

export async function refreshCheckoutStatus() {
  const id = ++requestId;
  publish('loading');
  const next = await fetchCheckoutStatus();
  if (id !== requestId) return 'unknown';
  publish(next);
  return next;
}

function onFocus() {
  void refreshCheckoutStatus();
}

export function subscribeCheckoutStatus(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener('focus', onFocus);
    void refreshCheckoutStatus();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('focus', onFocus);
      requestId += 1;
      state = 'loading';
    }
  };
}

export function getCheckoutStatus() {
  return state;
}

export function getCheckoutServerStatus(): CheckoutStatus {
  return 'loading';
}
