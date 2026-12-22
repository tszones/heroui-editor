import { type Locale, localizePath } from '../i18n/config.ts';
import { buttonPage, hasCode } from './buy-path.ts';
import { startCheckout } from './checkout-api.ts';

export type BuyState = 'opening' | 'closed' | 'failed';

let state: BuyState = 'opening';
let running = false;
const listeners = new Set<() => void>();

function publish(next: BuyState) {
  state = next;
  for (const listener of listeners) listener();
}

/** Where the buyer came from, for the way back. */
export function buttonPageIn(search: string) {
  return buttonPage('/' + (new URLSearchParams(search).get('from') ?? ''));
}

export async function buyNow(locale: Locale) {
  if (running) return;
  running = true;
  publish('opening');
  const { search } = window.location;
  const outcome = await startCheckout({
    locale,
    returnPath: localizePath(locale, buttonPageIn(search)),
    code: hasCode(search),
  });
  // Replaced, so the back button leaves the purchase instead of repeating it.
  if (outcome.kind === 'redirect') return window.location.replace(outcome.url);
  running = false;
  publish(outcome.kind === 'disabled' ? 'closed' : 'failed');
}

/** Showing the page is the request to buy. */
export function subscribeBuy(listener: () => void, locale: Locale) {
  const first = listeners.size === 0;
  listeners.add(listener);
  if (first) void buyNow(locale);
  return () => {
    listeners.delete(listener);
  };
}

export const getBuyState = () => state;
export const getServerBuyState = (): BuyState => 'opening';
