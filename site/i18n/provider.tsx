import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
} from 'react';

import { type Locale, localeHtmlLang } from './config.ts';
import { siteMessages } from './locale-data.ts';
import { en } from './messages/en/index.ts';
import type { Messages } from './messages/index.ts';

export type I18nContextValue = {
  locale: Locale;
  t: Messages;
  /** Unprefixed site path, for example `/docs/introduction`. */
  path: string;
};

const defaultValue: I18nContextValue = {
  locale: 'en',
  t: en,
  path: '/',
};

const SiteI18nContext = createContext<I18nContextValue>(defaultValue);

export function SiteI18nProvider({
  locale,
  path,
  messages,
  children,
}: Omit<I18nContextValue, 't'> & {
  /** The loaded catalog for `locale`; defaults to the locale registry. */
  messages?: Messages;
  children: ReactNode;
}) {
  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    const lang = localeHtmlLang[locale];
    if (document.documentElement.lang !== lang)
      document.documentElement.lang = lang;
    if (document.documentElement.dir !== 'ltr')
      document.documentElement.dir = 'ltr';
  }, [locale]);
  const value = useMemo(
    () => ({ locale, t: messages ?? siteMessages(locale), path }),
    [locale, messages, path]
  );
  return (
    <SiteI18nContext.Provider value={value}>
      {children}
    </SiteI18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(SiteI18nContext);
}

export function useMessages(): Messages {
  return useContext(SiteI18nContext).t;
}

export function formatMessage(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}
