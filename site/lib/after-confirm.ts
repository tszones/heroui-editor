import { type Locale, localeBase, localizePath } from '../i18n/config.ts';
import { safeNext } from './safe-next.ts';

const storageKey = 'heroui-editor:after-confirm';
const keepMs = 24 * 60 * 60 * 1000;

/** `next` with the language prefix, unless it has one already. */
export function localDestination(locale: Locale, next: string) {
  const base = localeBase(locale);
  const localized =
    base !== '' &&
    ['', '/', '?', '#'].some((end) =>
      end ? next.startsWith(base + end) : next === base
    );
  return localized ? next : localizePath(locale, next);
}

/**
 * The link in the email usually opens in another tab, which does not know that
 * the visitor was about to buy. Both tabs then go back to the same page.
 */
export function rememberNext(next: string) {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ next, until: Date.now() + keepMs })
    );
  } catch {
    // The tab that asked still knows where to go.
  }
}

export function rememberedNext() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as {
      next?: string;
      until?: number;
    } | null;
    if (value?.until && value.until > Date.now())
      return safeNext(value.next, '');
  } catch {
    // Treated as nothing remembered.
  }
  return '';
}

export function forgetNext() {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // It expires by itself.
  }
}
