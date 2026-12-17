export const locales = ['en', 'zh-CN'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
export const LOCALE_STORAGE_KEY = 'heroui-editor-locale';

export const localeNames: Record<Locale, string> = {
  en: 'English',
  'zh-CN': '简体中文',
};

export const localeShortNames: Record<Locale, string> = {
  en: 'EN',
  'zh-CN': '中',
};

export const localeHtmlLang: Record<Locale, string> = {
  en: 'en',
  'zh-CN': 'zh-CN',
};

export const localeOgLocale: Record<Locale, string> = {
  en: 'en_US',
  'zh-CN': 'zh_CN',
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && locales.includes(value as Locale);
}

/** Split a pathname into its locale prefix and the unprefixed site path. */
export function stripLocale(pathname: string): {
  locale: Locale;
  path: string;
} {
  const clean = pathname || '/';
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    const prefix = '/' + locale;
    if (clean === prefix) return { locale, path: '/' };
    if (clean.startsWith(prefix + '/'))
      return { locale, path: clean.slice(prefix.length) || '/' };
  }
  return {
    locale: defaultLocale,
    path: clean.startsWith('/') ? clean : '/' + clean,
  };
}

/** Add the locale prefix. English keeps the legacy unprefixed URLs. */
export function localizePath(locale: Locale, path: string): string {
  const normalized = path.startsWith('/') ? path : '/' + path;
  if (locale === defaultLocale) return normalized;
  return normalized === '/' ? '/' + locale : '/' + locale + normalized;
}

export function localeBase(locale: Locale): string {
  return locale === defaultLocale ? '' : '/' + locale;
}

export function alternateLocale(locale: Locale): Locale {
  return locale === defaultLocale ? 'zh-CN' : defaultLocale;
}

export function readStoredLocale(): Locale | null {
  try {
    const value = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

export function storeLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // The URL still carries the locale when storage is unavailable.
  }
}

export function browserPreferredLocale(): Locale {
  if (typeof navigator === 'undefined') return defaultLocale;
  const languages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];
  return languages.some((language) => /^zh(?:-|$)/i.test(language ?? ''))
    ? 'zh-CN'
    : defaultLocale;
}

/** Alternate URL for the current page, preserving search and hash. */
export function localeSwitchUrl(next: Locale): string {
  if (typeof window === 'undefined') return localizePath(next, '/');
  const { path } = stripLocale(window.location.pathname);
  return (
    localizePath(next, path) + window.location.search + window.location.hash
  );
}
