import type { EditorMessagesOverride } from 'heroui-editor';

import type { Locale } from './config.ts';
import { zhEditorMessages } from './editor-messages-zh.ts';

const editorMessages: Record<Locale, EditorMessagesOverride | undefined> = {
  en: undefined,
  'zh-CN': zhEditorMessages,
};

export function editorMessagesFor(locale: Locale) {
  return editorMessages[locale];
}
