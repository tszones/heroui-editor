import type { EditorMessagesOverride } from 'heroui-editor';

import type { Locale } from './config.ts';
import { zhEditorMessages } from './editor-messages-zh.ts';

const editorMessages: Record<Locale, EditorMessagesOverride | undefined> = {
  en: undefined,
  'zh-CN': zhEditorMessages,
};

/** Locale file that supplies the EditorMessages override. English uses package defaults. */
export const editorMessageSources: Partial<Record<Locale, string>> = {
  'zh-CN': 'editor-messages-zh.ts',
};

export function editorMessagesFor(locale: Locale) {
  return editorMessages[locale];
}
