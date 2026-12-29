import { useSyncExternalStore } from 'react';
import { defaultLocale, type Locale, localizePath, readStoredLocale } from './config.ts';

// Match the Playground route with Wouter's default case and trailing slash rules.
export function isPlaygroundPath(path: string) {
  return /^\/playground\/?$/i.test(path);
}

const neverChanges = () => () => undefined;

export function useLocaleRedirect(locale: Locale, path: string) {
  // Only a real locale redirect needs the suffix. Publishing a hash as a
  // separate update during hydration discards the suspended route's markup.
  return useSyncExternalStore(
    neverChanges,
    () => {
      const stored = readStoredLocale();
      if (locale !== defaultLocale || !stored || stored === locale) return null;
      return localizePath(stored, path) + window.location.search + window.location.hash;
    },
    () => null
  );
}
