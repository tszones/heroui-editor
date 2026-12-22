import type { EditorMessagesOverride } from 'heroui-editor';
import { use } from 'react';
import { editorMessagesFor } from '../i18n/editor-messages.ts';
import type { EditorLanguageId } from './editor-language-names.ts';

const sources: Record<
  Exclude<EditorLanguageId, 'en' | 'zh-CN'>,
  () => Promise<EditorMessagesOverride>
> = {
  'zh-TW': () => import('heroui-editor/locales/zh-TW').then((m) => m.zhTW),
  ja: () => import('heroui-editor/locales/ja').then((m) => m.ja),
  ko: () => import('heroui-editor/locales/ko').then((m) => m.ko),
  es: () => import('heroui-editor/locales/es').then((m) => m.es),
  fr: () => import('heroui-editor/locales/fr').then((m) => m.fr),
  de: () => import('heroui-editor/locales/de').then((m) => m.de),
  'pt-BR': () => import('heroui-editor/locales/pt-BR').then((m) => m.ptBR),
  ar: () => import('heroui-editor/locales/ar').then((m) => m.ar),
};

type Labels = EditorMessagesOverride | undefined;

const loaded = new Map<EditorLanguageId, Labels>([
  ['en', undefined],
  ['zh-CN', editorMessagesFor('zh-CN')],
]);
const loading = new Map<EditorLanguageId, Promise<Labels>>();

/** Loads the labels once. A failed download can be tried again. */
export function loadEditorLanguage(id: EditorLanguageId): Promise<Labels> {
  const known = loading.get(id);
  if (known) return known;
  const source = id === 'en' || id === 'zh-CN' ? null : sources[id];
  const labels = source
    ? source().then((messages) => {
        loaded.set(id, messages);
        return messages;
      })
    : Promise.resolve(loaded.get(id));
  loading.set(id, labels);
  labels.catch(() => loading.delete(id));
  return labels;
}

/** Labels of a language. Suspends only when nothing loaded them before. */
export function useEditorLanguageLabels(id: EditorLanguageId): Labels {
  return loaded.has(id) ? loaded.get(id) : use(loadEditorLanguage(id));
}

let chosen: EditorLanguageId | null = null;
const listeners = new Set<() => void>();

export const demoLanguage = {
  get: () => chosen,
  onServer: () => null,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  /** Every demo on the site shows this language once its labels are here. */
  async choose(id: EditorLanguageId) {
    await loadEditorLanguage(id);
    chosen = id;
    for (const listener of listeners) listener();
  },
};
