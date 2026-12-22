import { stripLocale } from '../i18n/config.ts';

/** Pages with a purchase button. Leaving the payment page leads back there. */
const buttonPages = ['/pro', '/pricing', '/purchases'] as const;

export function buttonPage(address: string) {
  const { path } = stripLocale(address.split(/[?#]/, 1)[0] || '/');
  return buttonPages.find((page) => page === path) ?? '/pricing';
}

/** A link like `/pro?code` is for buyers with a promotion code. */
export function hasCode(search: string) {
  return new URLSearchParams(search).has('code');
}

/** Opens the payment page at once. Signing in on the way leads here. */
export function buyPath(returnPath: string, code: boolean) {
  const from = buttonPage(returnPath).slice(1);
  return `/buy?from=${from}${code ? '&code=1' : ''}`;
}
