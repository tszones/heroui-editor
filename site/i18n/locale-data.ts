import type { EditorMessagesOverride } from 'heroui-editor';

import type { Locale } from './config.ts';
import { en } from './messages/en/index.ts';
import type { Messages } from './messages/index.ts';

/**
 * The site copy and editor labels of one locale. English is part of the entry
 * bundle, because every page needs site copy to render. Other locales keep
 * their copy in a chunk that loads only when somebody opens that language.
 */
export type { Messages };
export type LocaleData = {
  messages: Messages;
  editorMessages: EditorMessagesOverride | undefined;
};

const catalog = new Map<Locale, LocaleData>([
  ['en', { messages: en, editorMessages: undefined }],
]);
const pending = new Map<Locale, Promise<LocaleData>>();

export function registeredLocale(locale: Locale): LocaleData | undefined {
  return catalog.get(locale);
}

/** Build scripts and tests start with every catalog they read. */
export function registerLocale(locale: Locale, data: LocaleData): void {
  catalog.set(locale, data);
}

async function fetchLocale(locale: Locale): Promise<LocaleData> {
  switch (locale) {
    case 'zh-CN': {
      const [messages, editorMessages] = await Promise.all([
        import('./messages/zh-CN/index.ts'),
        loadEditorMessages(locale),
      ]);
      return { messages: messages.zhCN, editorMessages };
    }
    case 'en':
      return { messages: en, editorMessages: undefined };
    default:
      throw new Error(`No catalog chunk for locale ${locale satisfies never}`);
  }
}

export function loadLocale(locale: Locale): Promise<LocaleData> {
  const ready = catalog.get(locale);
  if (ready) return Promise.resolve(ready);
  const current = pending.get(locale);
  if (current) return current;
  const request = fetchLocale(locale)
    .then((data) => {
      catalog.set(locale, data);
      return data;
    })
    .finally(() => {
      pending.delete(locale);
    });
  pending.set(locale, request);
  return request;
}

/** Package labels for the editor. English uses the package defaults. */
export function loadEditorMessages(
  locale: Locale
): Promise<EditorMessagesOverride | undefined> {
  if (locale === 'en') return Promise.resolve(undefined);
  const ready = catalog.get(locale);
  if (ready) return Promise.resolve(ready.editorMessages);
  return fetchEditorMessages(locale);
}

async function fetchEditorMessages(
  locale: Locale
): Promise<EditorMessagesOverride | undefined> {
  switch (locale) {
    case 'zh-CN':
      return (await import('heroui-editor/locales/zh-CN')).zhCN;
    case 'en':
      return undefined;
    default:
      throw new Error(
        `No editor labels for locale ${locale satisfies never}`
      );
  }
}

export function siteMessages(locale: Locale): Messages {
  const data = catalog.get(locale);
  if (!data) throw new Error(`Locale ${locale} has not been loaded yet`);
  return data.messages;
}
