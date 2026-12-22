import type { EditorMessagesOverride } from 'heroui-editor';
import { zhCN } from 'heroui-editor/locales/zh-CN';

import type { Locale } from './config.ts';

const editorMessages: Record<Locale, EditorMessagesOverride | undefined> = {
  en: undefined,
  'zh-CN': zhCN,
};

/** Package file with the labels of a locale. English uses package defaults. */
export const editorMessageSources: Partial<Record<Locale, string>> = {
  'zh-CN': 'src/locales/zh-cn.ts',
};

export function editorMessagesFor(locale: Locale) {
  return editorMessages[locale];
}
