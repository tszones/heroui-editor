import { useMemo, useSyncExternalStore } from 'react';
import { demandStore } from './demand-store.ts';
import { useEditorMessages } from './editor-messages.tsx';

export type EmojiNames = Record<string, string>;

/** Chinese has its names in the language file. These are downloaded with the first emoji menu. */
const stores = {
  ar: demandStore(() => import('./locales/ar-emoji.ts')),
  de: demandStore(() => import('./locales/de-emoji.ts')),
  es: demandStore(() => import('./locales/es-emoji.ts')),
  fr: demandStore(() => import('./locales/fr-emoji.ts')),
  ja: demandStore(() => import('./locales/ja-emoji.ts')),
  ko: demandStore(() => import('./locales/ko-emoji.ts')),
  pt: demandStore(() => import('./locales/pt-br-emoji.ts')),
};
type Store = (typeof stores)[keyof typeof stores];

const storeOf = (locale = ''): Store | undefined =>
  Object.entries(stores).find(([name]) => locale.split('-')[0] === name)?.[1];
const never = () => () => undefined;

export interface EmojiNaming {
  /** Empty until they have arrived. The English names are there meanwhile. */
  names: EmojiNames;
  /** Downloads them, when an emoji menu opens. */
  ask: () => void;
}

/** What the emoji are called in the language of the labels. */
export function useEmojiNames(): EmojiNaming {
  const { emojiNames, locale } = useEditorMessages();
  const store = storeOf(locale);
  const read = () => {
    const state = store?.read();
    return state && 'module' in state ? state.module.emojiNames : null;
  };
  const official = useSyncExternalStore(
    store?.listen ?? never,
    read,
    () => null
  );
  return useMemo(
    () => ({
      names: official ? { ...official, ...emojiNames } : emojiNames,
      ask: () => store?.warm(),
    }),
    [official, emojiNames, store]
  );
}
