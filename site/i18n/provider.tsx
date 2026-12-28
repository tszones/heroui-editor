import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
} from 'react';

import { useLibrary } from '../ui/library-context.ts';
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
  const library = useLibrary();
  const value = useMemo(() => {
    const original = messages ?? siteMessages(locale);
    const hero = library === 'hero' ? original.hero : {
      ...original.hero,
      titleLine2: original.hero.titleLine2.replace('HeroUI','shadcn/ui'),
      body: locale === 'zh-CN' ? '用 shadcn/ui 组件编辑同一份文档。试试工具栏、斜杠菜单和代码块。' : 'Edit the same document with shadcn/ui controls. Try the toolbar, slash commands and code blocks.',
    };
    return { locale, t: library === 'hero' ? original : {...original, hero}, path };
  }, [locale, messages, path, library]);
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
